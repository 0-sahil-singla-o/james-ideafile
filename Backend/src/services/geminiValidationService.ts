import axios from "axios";
import { env } from "../config/env";
import { SubcategoryCodeEnum } from "../validators/categorizerValidator";
import { cacheManager } from "./cacheManager";
import { SUBCATEGORY_LOOKUP } from "../types/category";

export interface ValidationResult {
  status: "verified" | "corrected" | "skipped" | "failed";
  message?: string;
  local_protocol?: string;
}

export interface TokenUsage {
  normalInput: number;
  cachedInput: number;
  output: number;
  total: number;
}

export interface ValidationResponse {
  category: string | null;
  tokens: TokenUsage;
  costUsd: number;
}

const CATEGORY_VALUES = SubcategoryCodeEnum.options;

const MAX_RETRIES = 2; // total attempts
const RETRY_DELAY_MS = 1000; // wait 1s before retry

/**
 * Ordered fallback chain for thinkingLevel.
 *
 * On a 400 "thinking not supported" error the retry loop steps through
 * this list from the current level downward until the request succeeds
 * or all options are exhausted (null = omit thinkingConfig entirely).
 *
 * This makes the system automatically resilient to future Gemini models
 * that drop support for a level — no code change needed.
 */
const THINKING_LEVEL_FALLBACK_CHAIN = ["MINIMAL", "LOW", null] as const;
type ThinkingLevel = typeof THINKING_LEVEL_FALLBACK_CHAIN[number];

/**
 * Builds the initial thinkingConfig object to attempt for a given model,
 * or returns null to omit the field entirely.
 *
 * Decision rules (in order):
 *  1. Any "*-lite" model → omit thinkingConfig (lite models never support it)
 *  2. gemini-3.7* (non-lite) → use LOW (MINIMAL was removed in this generation)
 *  3. All other models → use the env-configured level (default: MINIMAL)
 *     Unknown / future models fall into this bucket and rely on the
 *     runtime fallback chain in askGeminiWithRetry() for safety.
 */
function getInitialThinkingConfig(modelName: string): Record<string, unknown> | null {
  const model = modelName.toLowerCase().replace("models/", "");

  // Rule 1: All lite variants — lite models do not support thinkingConfig
  if (model.includes("lite")) {
    return null;
  }

  const envLevel = (env.geminiThinkingLevel || "minimal").toUpperCase();

  // If explicitly set to "none" → omit
  if (envLevel === "NONE") {
    return null;
  }

  // Rule 2: gemini-3.7 dropped MINIMAL — floor to LOW
  if (model.includes("3.7")) {
    const safeLevel = envLevel === "MINIMAL" ? "LOW" : envLevel;
    return { thinkingLevel: safeLevel };
  }

  // Rule 3: All other models (3.1, 3.5, 3.6, 2.5-era, future 3.x)
  // Send the env-configured level. The runtime fallback chain handles
  // any future model that drops support for this level.
  return { thinkingLevel: envLevel };
}

/**
 * Builds the fallback sequence of thinkingConfig values to attempt,
 * starting from the initial config for this model.
 *
 * Example for gemini-3.7-flash (initial = LOW):
 *   [ { thinkingLevel: "LOW" }, null ]
 *
 * Example for gemini-3.5-flash (initial = MINIMAL):
 *   [ { thinkingLevel: "MINIMAL" }, { thinkingLevel: "LOW" }, null ]
 *
 * Example for any *-lite model (initial = null):
 *   [ null ]  — only one attempt, no thinking
 */
function buildFallbackSequence(
  initialConfig: Record<string, unknown> | null
): (Record<string, unknown> | null)[] {
  if (initialConfig === null) {
    return [null];
  }

  const startLevel = (initialConfig.thinkingLevel as string) ?? "LOW";
  const startIdx = THINKING_LEVEL_FALLBACK_CHAIN.indexOf(startLevel as ThinkingLevel);

  const remaining = startIdx >= 0
    ? THINKING_LEVEL_FALLBACK_CHAIN.slice(startIdx)
    : (["LOW", null] as ThinkingLevel[]); // Unknown level → start safe from LOW

  return remaining.map(level =>
    level === null ? null : { thinkingLevel: level }
  );
}

/**
 * Returns true if the error is a 400 caused specifically by an
 * unsupported thinkingLevel — not by a bad payload or expired cache.
 * Matches across different Gemini error message phrasings to be
 * resilient to future API wording changes.
 */
function isThinkingNotSupportedError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (error.response?.status !== 400) return false;
  const message: string = (error.response?.data?.error?.message ?? "").toLowerCase();
  return (
    message.includes("thinking level") ||
    message.includes("thinking_level") ||
    message.includes("thinkinglevel") ||
    message.includes("thinking is not supported") ||
    message.includes("thinking config") ||
    message.includes("thinkingconfig")
  );
}

export class GeminiValidationService {
  isEnabled(): boolean {
    return Boolean(env.geminiApiKey);
  }

  async validate(
    rawQuery: string,
    context: string,
    localPrediction?: string
  ): Promise<ValidationResponse> {
    if (!this.isEnabled()) {
      return { category: null, tokens: { normalInput: 0, cachedInput: 0, output: 0, total: 0 }, costUsd: 0 };
    }

    try {
      const verified = await this.askGeminiWithRetry(rawQuery, context, localPrediction);
      return verified;
    } catch (error) {
      const reason = axios.isAxiosError(error)
        ? `${error.response?.status ?? error.code ?? "ERR"} ${JSON.stringify(error.response?.data) ?? error.message}`
        : String(error);
      console.warn(`[geminiValidation] all attempts failed: ${reason}`);
      throw new Error(reason);
    }
  }



  /**
   * Retry loop with two independent failure modes handled:
   *
   * 1. Thinking-level 400 error → step to next level in fallback chain
   *    (no delay, immediate retry — this is a config issue, not load)
   *
   * 2. Cache expiration 400/404 → invalidate + rebuild cache, then retry
   *    (with RETRY_DELAY_MS delay)
   *
   * The fallback sequence is built once from the model's initial config
   * and consumed slot-by-slot as thinking errors occur.
   */
  private async askGeminiWithRetry(
    rawQuery: string,
    context: string,
    localPrediction?: string
  ): Promise<ValidationResponse> {
    let lastError: unknown;

    const initialConfig = getInitialThinkingConfig(env.geminiModel);
    const fallbackSequence = buildFallbackSequence(initialConfig);

    // thinkingFallbackIdx tracks which slot in fallbackSequence to use next
    let thinkingFallbackIdx = 0;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      let cacheName: string | null = null;

      const currentThinkingConfig = fallbackSequence[
        Math.min(thinkingFallbackIdx, fallbackSequence.length - 1)
      ];

      try {
        cacheName = await cacheManager.ensureGeminiCache();
        const result = await this.askGemini(rawQuery, context, cacheName, currentThinkingConfig, localPrediction);
        return result;
      } catch (error: any) {
        lastError = error;

        const isAxiosError = axios.isAxiosError(error);
        const status = isAxiosError ? error.response?.status : null;
        const reason = isAxiosError
          ? `${status ?? error.code ?? "ERR"} ${JSON.stringify(error.response?.data) ?? error.message}`
          : String(error);

        console.warn(`[geminiValidation] Attempt ${attempt} failed: ${reason}`);

        // Handle thinking-level incompatibility — step through fallback chain
        if (isThinkingNotSupportedError(error)) {
          thinkingFallbackIdx++;
          if (thinkingFallbackIdx < fallbackSequence.length) {
            const nextConfig = fallbackSequence[thinkingFallbackIdx];
            const nextLevel = nextConfig
              ? (nextConfig.thinkingLevel as string)
              : "omitted (no thinkingConfig)";
            console.warn(`[geminiValidation] Thinking level not supported. Falling back to: ${nextLevel}`);
            // No delay for thinking fallback — config error, not rate limit
            // Don't count this as a "real" attempt — decrement so we get another try
            attempt--;
            continue;
          }
          // Exhausted all fallback levels
          console.warn(`[geminiValidation] All thinking fallback levels exhausted for model: ${env.geminiModel}`);
        }

        // Handle Cache Expiration (400 non-thinking or 404) → rebuild cache
        if (
          isAxiosError &&
          (status === 400 || status === 404) &&
          cacheName &&
          !isThinkingNotSupportedError(error)
        ) {
          await cacheManager.handleCacheInvalidation(cacheName);
        }

        if (attempt < MAX_RETRIES) {
          await this.delay(RETRY_DELAY_MS);
        }
      }
    }

    throw lastError;
  }


  private async askGemini(
    rawQuery: string,
    context: string,
    cacheName: string | null,
    thinkingConfig: Record<string, unknown> | null,
    localPrediction?: string
  ): Promise<ValidationResponse> {

    const prompt = [
      `QUERY:`,
      `"${rawQuery}"`,
      "",
      ...(localPrediction ? [`LOCAL MODEL SUGGESTION:`, `${localPrediction}`, ""] : []),
      `SEARCH CONTEXT:`,
      context,
      "",
      `KNOWLEDGE GRAPH:`,
      `[Extracted automatically in search context]`,
      "",
      `EXECUTE THE CLASSIFICATION ALGORITHM from the cached instructions.`,
      `Follow the steps in order. Return ONLY the single alphanumeric code (e.g. 2K).`
    ].join("\n");


    const modelStr = env.geminiModel.startsWith("models/") ? env.geminiModel : `models/${env.geminiModel}`;
    const url = `https://generativelanguage.googleapis.com/v1beta/${modelStr}:generateContent?key=${env.geminiApiKey}`;

    const startTime = Date.now();

    const requestBody: any = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "text/plain",
        temperature: 0.0,
        topP: 1.0,
        topK: 1,
      }
    };

    // Apply thinkingConfig only when non-null.
    // null = omit the field entirely (required for lite models and "none" setting).
    if (thinkingConfig !== null) {
      requestBody.generationConfig.thinkingConfig = thinkingConfig;
    }

    if (cacheName) {
      requestBody.cachedContent = cacheName;
    }

    const response = await axios.post(url, requestBody, {
      headers: { "Content-Type": "application/json" },
      timeout: 15000, // 15s timeout
    });

    const latencyMs = Date.now() - startTime;

    // Extract Token Usage Metrics
    const usage = response.data?.usageMetadata || {};
    const promptTokenCount = usage.promptTokenCount ?? 0;
    const cachedContentTokenCount = usage.cachedContentTokenCount ?? 0;
    const candidatesTokenCount = usage.candidatesTokenCount ?? 0; // Output
    const thoughtsTokenCount = usage.thoughtsTokenCount ?? 0;     // Thinking
    const totalTokenCount = usage.totalTokenCount ?? 0;

    const normalInput = promptTokenCount - cachedContentTokenCount;
    const costUsd = (normalInput / 1000000) * 0.25
                  + (cachedContentTokenCount / 1000000) * 0.025
                  + (candidatesTokenCount / 1000000) * 1.50;

    const tokenUsage: TokenUsage = {
      normalInput,
      cachedInput: cachedContentTokenCount,
      output: candidatesTokenCount,
      total: totalTokenCount
    };

    // Log the thinking config actually used for this request
    const thinkingLabel = thinkingConfig
      ? (thinkingConfig.thinkingLevel as string) ?? JSON.stringify(thinkingConfig)
      : "omitted (lite/none)";

    console.log(`\n────────────────────────────────────────────────────────`);
    console.log(`[Gemini Request]`);
    console.log(`Model:              ${env.geminiModel}`);
    console.log(`Thinking Config:    ${thinkingLabel}`);
    console.log(`Cache:              ${cacheName ? (cachedContentTokenCount > 0 ? 'HIT' : 'MISS/NEW') : 'DISABLED'}`);
    console.log(`Normal Input:       ${normalInput}`);
    console.log(`Cached Input:       ${cachedContentTokenCount}`);
    console.log(`Output:             ${candidatesTokenCount}`);
    if (thoughtsTokenCount > 0) {
      console.log(`Thinking Tokens:    ${thoughtsTokenCount}`);
    }
    console.log(`Total Tokens:       ${totalTokenCount}`);
    console.log(`Est. Cost:          $${costUsd.toFixed(6)}`);
    console.log(`Latency:            ${latencyMs} ms`);
    console.log(`────────────────────────────────────────────────────────\n`);

    const parts = response.data?.candidates?.[0]?.content?.parts ?? [];

    // Filter out internal thought parts (present on thinking-enabled models).
    // Thought parts are marked with `thought: true` and contain the model's
    // internal reasoning trace — NOT the final answer. Failing to filter them
    // causes the thought text to bleed into the parsed category code.
    const text = parts
      .filter((p: any) => !p.thought)
      .map((p: any) => p.text ?? "")
      .join("")
      .trim();

    if (CATEGORY_VALUES.includes(text)) {
      return { category: text, tokens: tokenUsage, costUsd };
    } else {
      console.warn(`[geminiValidation] Invalid category code returned: "${text}"`);
    }

    return { category: null, tokens: tokenUsage, costUsd };
  }


  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

