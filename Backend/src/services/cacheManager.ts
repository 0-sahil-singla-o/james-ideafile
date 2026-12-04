import axios from "axios";
import crypto from "crypto";
import { env } from "../config/env";
import { redisClient } from "../config/redis";
import { SUBCATEGORY_LOOKUP } from "../types/category";
import { TIE_BREAKERS } from "../config/tieBreakers";

export class CacheManager {
  private getStaticPayload(): string {
    // Taxonomy format: code (name) [primitive]: shortDefinition Examples: kw1, kw2, ...
    const definitions = ["COMPLETE TAXONOMY (Step 3 — last resort only):"];
    for (const [code, lookup] of Object.entries(SUBCATEGORY_LOOKUP)) {
      const examples = lookup.keywords.join(', ');
      definitions.push(`${code} (${lookup.name}) [${lookup.primitive}]: ${lookup.shortDefinition} Examples: ${examples}`);
    }

    return [
      "CLASSIFICATION ALGORITHM — YOU ARE AN EXECUTOR, NOT A JUDGE.",
      "Execute the steps below IN ORDER. Stop at the first step that produces a match. Do not skip ahead.",
      "",
      "ABSOLUTE CONSTRAINTS (always apply, cannot be overridden by any reasoning):",
      "- Your pre-trained world knowledge about what an entity physically IS does not override Steps 1 or 2.",
      "- Example: 'PlayStation is a gaming console' is NOT valid evidence. If a tie-breaker rule maps it elsewhere, you MUST follow that rule.",
      "- Return ONLY the raw alphanumeric code (e.g. 2K). No explanation. No alternatives. No punctuation.",
      "- Only return a code that exists in the taxonomy in Step 3.",
      "- Do not create a new category code.",
      "",
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      "STEP 1 — SCAN TIE-BREAKER RULES (HIGHEST PRIORITY):",
      "Before doing anything else, read each rule below against the query.",
      "If the query matches any rule → return that rule's code IMMEDIATELY. STOP. Do not proceed to Step 2 or 3.",
      "Do not restrict to suggestions from another model — check ALL rules.",
      "",
      TIE_BREAKERS,
      "",
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      "STEP 2 — EVALUATE LOCAL MODEL SUGGESTION & SEARCH CONTEXT (only if Step 1 had NO match):",
      "You are provided with a [LOCAL MODEL SUGGESTION]. Evaluate if the search context fully supports this suggestion.",
      "If a [STRUCTURAL DOMAIN: ...] tag is present in the context, treat it as a strong structural clue when choosing a category, especially if the query is ambiguous. However, if the query intent and context clearly target a specific underlying domain (such as creative content/media, functional software/AI, a physical asset/collectible, a live experience, or a geographic place) rather than the organization or marque itself, classify according to that primary intent.",
      "If a [Knowledge Graph] definition is present, treat it as authoritative entity context when it matches the intended sense of the query. If the Knowledge Graph entry describes a parent company/organization while the query targets its content, tool, product, or another domain sense supported by context, follow the intended sense.",
      "When a query represents a primary conceptual dictionary definition (such as an abstract emotional/felt state under THEORY 8D, or a human developmental life-stage transition under ERA 7F), classify according to that fundamental conceptual meaning. Do NOT treat coincidental film, television, or book titles that happen to share the same dictionary phrase as the intended entity unless the query explicitly contains media-specific modifiers (e.g. film, movie, episode, director, cast, trailer, book).",
      "Do not blindly trust the local suggestion. Only return it if the provided search context proves it is correct.",
      "Use search snippets as supporting evidence for disambiguation only.",
      "If Step 2 produces a clear match → return that code. STOP. Do not proceed to Step 3.",
      "",
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      "STEP 3 — USE TAXONOMY (last resort — only if Steps 1 and 2 are both inconclusive):",
      "Match the query against the definitions below. Select the single best matching code.",
      "",
      definitions.join("\n"),
    ].join("\n");
  }

  private getPayloadHash(payload: string): string {
    return crypto.createHash("sha256").update(payload).digest("hex").substring(0, 16);
  }

  async getGeminiCache(): Promise<string | null> {
    if (!env.geminiCacheEnabled || !env.geminiApiKey) return null;

    const payload = this.getStaticPayload();
    const hash = this.getPayloadHash(payload);
    const redisKey = `${env.geminiCacheRedisKey}:${hash}`;

    const cachedName = await redisClient.get(redisKey);
    return cachedName;
  }

  async createGeminiCache(): Promise<string> {
    const payload = this.getStaticPayload();
    const hash = this.getPayloadHash(payload);
    const redisKey = `${env.geminiCacheRedisKey}:${hash}`;

    console.log(`[CacheManager] Creating new Gemini explicit cache (Hash: ${hash})...`);

    const url = `https://generativelanguage.googleapis.com/v1beta/cachedContents?key=${env.geminiApiKey}`;

    const modelStr = env.geminiModel.startsWith("models/") ? env.geminiModel : `models/${env.geminiModel}`;

    const requestBody = {
      model: modelStr,
      contents: [{
        role: "user",
        parts: [{ text: payload }]
      }],
      ttl: `${env.geminiCacheTtl}s`
    };

    const response = await axios.post(url, requestBody, {
      headers: { "Content-Type": "application/json" }
    });

    const cacheName = response.data.name;
    console.log(`[CacheManager] Gemini Cache Created: ${cacheName}`);

    // Set Redis TTL slightly shorter than Gemini TTL to avoid race conditions
    const redisTtl = Math.max(1, env.geminiCacheTtl - 60);
    await redisClient.set(redisKey, cacheName, { EX: redisTtl });

    return cacheName;
  }

  async ensureGeminiCache(): Promise<string | null> {
    if (!env.geminiCacheEnabled || !env.geminiApiKey) return null;

    const payload = this.getStaticPayload();
    const hash = this.getPayloadHash(payload);
    const redisKey = `${env.geminiCacheRedisKey}:${hash}`;

    const existing = await redisClient.get(redisKey);
    if (existing) {
      return existing;
    }

    // Single-Flight lock to prevent stampede
    const lockKey = `${redisKey}:lock`;
    const acquired = await redisClient.set(lockKey, "1", { NX: true, EX: 30 });

    if (acquired) {
      try {
        const newCacheName = await this.createGeminiCache();
        return newCacheName;
      } catch (err) {
        throw err;
      } finally {
        await redisClient.del(lockKey);
      }
    } else {
      console.log(`[CacheManager] Cache creation in progress by another request, waiting...`);
      for (let i = 0; i < 30; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const check = await redisClient.get(redisKey);
        if (check) return check;
      }
      throw new Error("Timeout waiting for Gemini cache creation lock");
    }
  }

  async deleteGeminiCache(cacheName?: string): Promise<void> {
    if (!env.geminiApiKey) return;

    const payload = this.getStaticPayload();
    const hash = this.getPayloadHash(payload);
    const redisKey = `${env.geminiCacheRedisKey}:${hash}`;

    const targetCacheName = cacheName || await redisClient.get(redisKey);

    if (targetCacheName) {
      console.log(`[CacheManager] Deleting Gemini explicit cache: ${targetCacheName}`);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/${targetCacheName}?key=${env.geminiApiKey}`;
        await axios.delete(url);
      } catch (err: any) {
        console.warn(`[CacheManager] Failed to delete cache from Gemini (it may already be expired):`, err.response?.data || err.message);
      }
    }

    await redisClient.del(redisKey);
  }

  async handleCacheInvalidation(cacheName: string): Promise<void> {
    console.warn(`[CacheManager] Cache ${cacheName} invalid/expired. Forcing rebuild...`);
    await this.deleteGeminiCache(cacheName);
  }
}

export const cacheManager = new CacheManager();
