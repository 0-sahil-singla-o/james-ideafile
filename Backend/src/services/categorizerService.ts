import { ContextService } from "./contextService";
import { ClassificationService } from "./classificationService";
import { CacheService } from "./cacheService";
import { SearchService } from "./searchService";
import { KnowledgeGraphService } from "./knowledgeGraphService";
import { WikipediaService } from "./wikipediaService";
import { GeminiValidationService } from "./geminiValidationService";
import { embeddingService } from "./embeddingService";
import { SemanticCacheService } from "./semanticCacheService";
import { ThreadTopic } from "../models/categorizerModel";
import { SUBCATEGORY_LOOKUP } from "../types/category";
import { HEURISTIC_CONFIG } from "../config/heuristic";


interface HeuristicSignals {
  rawQuery?: string;
  topConfidence: number;
  secondConfidence: number;
  delta: number;
  isRouterAgreed: boolean;
  wordCount: number;
  // Primitive-level agreement signals (for narrow Gemini bypass tier)
  nliPrimitive: string | null;
  miniLMPrimitive: string | null;
  isPrimitiveAgreed: boolean;
  hasKnowledgeGraphConflict?: boolean;
}

function evaluateGeminiBypass(signals: HeuristicSignals): {
  skip: boolean;
  score: number;
  reason: string;
} {
  const { topConfidence, delta, isRouterAgreed, wordCount, hasKnowledgeGraphConflict, isPrimitiveAgreed, rawQuery, nliPrimitive } = signals;

  if (hasKnowledgeGraphConflict) {
    return { skip: false, score: topConfidence, reason: "Local Model contradicts KG Structural Domain" };
  }

  // Inter-model domain disagreement: NLI and embedding router picked different domains
  // Escalate to Gemini Supervisor whenever models disagree on the fundamental primitive domain
  if (!isPrimitiveAgreed) {
    return { skip: false, score: topConfidence, reason: "Inter-Model Domain Disagreement (NLI vs MiniLM Primitive)" };
  }

  // Academic / Scholarly discipline framing requires Gemini supervision when local model predicts non-FIELD
  if (
    rawQuery &&
    nliPrimitive !== "FIELD" &&
    /\b(discipline|scholarship|curriculum|academic department|faculty of)\b/i.test(rawQuery)
  ) {
    return { skip: false, score: topConfidence, reason: "Academic Discipline Framing requires Gemini Field Supervision" };
  }

  // Local model bypass strictly requires high raw certainty (>= 0.85)
  if (topConfidence < 0.85) {
    return { skip: false, score: topConfidence, reason: "Raw Confidence < 0.85 requires Gemini supervision" };
  }

  if (delta < (HEURISTIC_CONFIG as any).MIN_DELTA_THRESHOLD) {
    return { skip: false, score: topConfidence, reason: `Delta < ${(HEURISTIC_CONFIG as any).MIN_DELTA_THRESHOLD}` };
  }

  let heuristicScore = topConfidence;
  heuristicScore += delta * HEURISTIC_CONFIG.DELTA_MULTIPLIER;
  heuristicScore += isRouterAgreed
    ? HEURISTIC_CONFIG.ROUTER_AGREEMENT_BONUS
    : (HEURISTIC_CONFIG as any).ROUTER_DISAGREEMENT_PENALTY;
  if (wordCount <= 3) heuristicScore += HEURISTIC_CONFIG.SHORT_QUERY_PENALTY;

  // Short queries and compact noun phrases (1-3 words) have high intrinsic lexical ambiguity — require high raw certainty (>= 0.98)
  if (wordCount <= 3 && topConfidence < 0.98) {
    return { skip: false, score: heuristicScore, reason: "Short Query/Phrase: High Ambiguity Requires Gemini Supervision" };
  }

  if (heuristicScore >= HEURISTIC_CONFIG.BYPASS_THRESHOLD) {
    return { skip: true, score: heuristicScore, reason: "Full Bypass: Combined Score Met" };
  }

  return { skip: false, score: heuristicScore, reason: "Combined Score Insufficient" };
}


export class CategorizerService {
  private searchService = new SearchService();
  private kgService = new KnowledgeGraphService();
  private wikipediaService = new WikipediaService();
  private enrichmentService = new ContextService();

  private classificationService = new ClassificationService();
  private validationService = new GeminiValidationService();
  private cacheService = new CacheService();
  private semanticCacheService = new SemanticCacheService();

  async categorize(threadId: string, rawQuery: string, useScraping: boolean = true) {
    const cacheKey = `categorize:${rawQuery.toLowerCase()}`;

    // ================= CACHE =================
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return { source: "cache", ...cached };
    }

    const tStart = performance.now();

    // ================= SEMANTIC CACHE WITH VALIDATION =================
    const queryEmbedding = await embeddingService.generateEmbedding(rawQuery);
    const semanticHits = await this.semanticCacheService.findSimilarTopN(queryEmbedding, 5);

    if (semanticHits.length > 0) {
      // 1. Get Primitive of current query for validation
      const currentPrimitives = await embeddingService.getTopCategories(rawQuery);
      const topPrimitives = new Set(
        currentPrimitives.nliCandidates.map(c => SUBCATEGORY_LOOKUP[c.code]?.primitive)
      );

      const words = rawQuery.toLowerCase().replace(/[^\w\s]/g, "").split(/\s+/).filter(Boolean);
      const isShortQuery = words.length <= 2;
      const threshold = isShortQuery ? 0.85 : 0.82;

      let bestCandidate = null;
      let highestScore = -Infinity;

      for (const hit of semanticHits) {
        // Strict Primitive Agreement: A cache hit must strictly match one of the candidate primitives
        const primitiveMatch = topPrimitives.has(hit.payload.global_category) ? 1 : 0;
        if (!primitiveMatch) continue;

        const cachedQuery = hit.payload.raw_query || "";
        const cachedWords = cachedQuery.toLowerCase().replace(/[^\w\s]/g, "").split(/\s+/).filter(Boolean);

        // Lexical Score (Jaccard Similarity)
        const intersection = words.filter(w => cachedWords.includes(w)).length;
        const union = new Set([...words, ...cachedWords]).size;
        const lexicalScore = union === 0 ? 0 : intersection / union;

        // Semantic Proximity Score (invert distance so higher is better, max 1)
        const semanticScore = Math.max(0, 1 - hit.distance);

        // Composite Score (w1=0.4, w2=0.3, w3=0.3)
        const compositeScore = (0.4 * semanticScore) + (0.3 * primitiveMatch) + (0.3 * lexicalScore);

        if (compositeScore > highestScore) {
          highestScore = compositeScore;
          bestCandidate = hit;
        }
      }

      if (bestCandidate && highestScore >= threshold) {
        return { source: "semantic-cache-validated", ...bestCandidate.payload };
      }
    }

    // ================= SEARCH =================
    const warnings: string[] = [];
    const usedServices: string[] = [];
    let searchResults: any = [];
    let kgResult: any = null;
    let wikiResult: any = null;
    let tSearch = performance.now();

    if (useScraping) {
      const [kgRes, wikiRes] = await Promise.allSettled([
        this.kgService.search(rawQuery),
        this.wikipediaService.search(rawQuery),
      ]);

      if (kgRes.status === 'fulfilled') {
        kgResult = kgRes.value;
        if (kgResult) usedServices.push("Knowledge Graph");
      } else {
        warnings.push("Knowledge Graph Layer Failed");
      }

      if (wikiRes.status === 'fulfilled') {
        wikiResult = wikiRes.value; // null if not found
        if (wikiResult) usedServices.push("Wikipedia");
      } else {
        warnings.push("Wikipedia Layer Failed");
      }

      // Fallback: Only hit the paid Serper API if Wikipedia has no summary
      if (!wikiResult) {
        try {
          searchResults = await this.searchService.search(rawQuery);
          if (searchResults?.organic?.length > 0) usedServices.push("Serper");
        } catch (error) {
          warnings.push("Serper Layer Failed");
        }
      }

      tSearch = performance.now();
    }

    // ================= CONTEXT =================
    const context = this.enrichmentService.enrich(rawQuery, searchResults, kgResult, wikiResult);

    const tContext = performance.now();

    // ================= EMBEDDING FILTER =================
    const topCategories = await embeddingService.getTopCategories(rawQuery, context, kgResult);
    console.log(`[CategorizerService] Routing ${topCategories.nliCandidates.length} subcategories to Local Model`);
    const tEmbedding = performance.now();

    // ================= PARALLEL EXECUTION =================
    const nliCandidatesWithDefs = topCategories.nliCandidates.map(c => {
      const lookup = SUBCATEGORY_LOOKUP[c.code];
      return lookup
        ? `  • ${c.code} (${lookup.name}): ${lookup.shortDefinition} Examples: ${lookup.keywords.join(', ')}`
        : `  • ${c.code}`;
    });

    // ================= SEQUENTIAL EXECUTION =================
    const classification = await this.classificationService.classify(
      rawQuery,
      context,
      topCategories.nliCandidates,
    );
    const tNliDone = performance.now();

    let geminiCategory: string | null = null;
    let geminiTokens = { normalInput: 0, cachedInput: 0, output: 0, total: 0 };
    let geminiCostUsd = 0;
    let tGeminiDone = tNliDone;

    const nliPrimitive    = SUBCATEGORY_LOOKUP[classification.category]?.primitive ?? null;
    const miniLMPrimitive = SUBCATEGORY_LOOKUP[topCategories.nliCandidates[0]?.code]?.primitive ?? null;
    const isPrimitiveAgreed = !!nliPrimitive && nliPrimitive === miniLMPrimitive;

    let hasKnowledgeGraphConflict = false;
    const domainMatch = context.match(/\[STRUCTURAL DOMAIN:\s*([^\]]+)\]/);
    if (domainMatch && nliPrimitive) {
      const allowedPrimitives = domainMatch[1].split("/").map(s => s.trim());
      if (!allowedPrimitives.includes(nliPrimitive)) {
        hasKnowledgeGraphConflict = true;
      }
    }

    const signals: HeuristicSignals = {
      rawQuery,
      topConfidence: classification.confidence,
      secondConfidence: classification.secondConfidence,
      delta: classification.confidence - classification.secondConfidence,
      isRouterAgreed: classification.category === topCategories.nliCandidates[0]?.code,
      wordCount: rawQuery.split(/\s+/).length,
      nliPrimitive,
      miniLMPrimitive,
      isPrimitiveAgreed,
      hasKnowledgeGraphConflict,
    };


    const heuristic = evaluateGeminiBypass(signals);

    if (!heuristic.skip) {
      try {
        const vResult = await this.validationService.validate(
          rawQuery,
          context,
          classification.category // Pass local prediction
        );
        geminiCategory = vResult.category;
        geminiTokens = vResult.tokens;
        geminiCostUsd = vResult.costUsd;
      } catch (e: any) {
        warnings.push("Gemini Layer Failed");
        heuristic.skip = true;
        heuristic.reason = "Gemini Supervisor offline. Relied on local model.";
      }
      tGeminiDone = performance.now();
    }


    const tBothDone = tGeminiDone;

    // ================= VERIFICATION LOGIC =================
    let routingTier = "Tier 3";
    let resolutionPath = "Classified via local BART NLI cross-encoder.";

    let validated = {
      category: classification.category,
      validation: { status: "verified", local_protocol: classification.category } as any,
    };

    if (heuristic.skip) {
      validated.validation.status = "skipped";
      validated.validation.message = `Bypassed Gemini Supervisor: ${heuristic.reason} (Score: ${heuristic.score.toFixed(3)})`;
    } else if (geminiCategory && geminiCategory !== classification.category) {
      validated = {
        category: geminiCategory,
        validation: {
          status: "corrected",
          message: `Adjusted by Gemini (local model said ${classification.category}).`,
          local_protocol: classification.category,
        },
      };
      routingTier = "Tier 4";
      resolutionPath = "Classified via Gemini Supervisor due to low confidence and correction.";
    } else if (geminiCategory && geminiCategory === classification.category) {
      routingTier = "Tier 4";
      resolutionPath = "Classified via local BART NLI cross-encoder and verified by Gemini Supervisor.";
    }


    const subCode = validated.category;
    const lookup = SUBCATEGORY_LOOKUP[subCode] || { primitive: "UNKNOWN", name: "Unknown" };

    let considered = Object.entries(classification.scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([code, weight]) => {
        const info = SUBCATEGORY_LOOKUP[code];
        return {
          code,
          name: info ? info.name : "Unknown",
          weight,
        } as any;
      });

    if (validated.validation.status === "corrected") {
      const geminiCode = validated.category;
      considered = considered.filter(c => c.code !== geminiCode);

      // Look up score or run micro-classification
      let realLocalScore = classification.scores[geminiCode];

      if (realLocalScore === 0 || realLocalScore === undefined) {
        console.log(`[CategorizerService] Gemini selected missed category ${geminiCode}. Running anchored micro-classification...`);

        // Build the competitor list with actual MiniLM scores
        const anchorCandidates = considered.map(c => {
          return { code: c.code, score: (topCategories as any).allScoresNormalized[c.code] || 0 };
        });
        const candidatesToScore = [...anchorCandidates, { code: geminiCode, score: (topCategories as any).allScoresNormalized[geminiCode] || 0 }];

        const microClassification = await this.classificationService.classify(
          rawQuery,
          context,
          candidatesToScore
        );

        realLocalScore = microClassification.scores[geminiCode] || 0.05;

        // Update the weights of the anchor competitors to reflect the new softmax distribution
        considered = considered.map(c => {
          let updatedScore = microClassification.scores[c.code];
          updatedScore = updatedScore !== undefined ? updatedScore : c.weight;
          return {
            ...c,
            weight: Math.max(0.01, Math.min(1.0, updatedScore))
          };
        });
      }

      // Clamp to prevent negative scores caused by heuristic penalties in the NLI model
      realLocalScore = Math.max(0.01, Math.min(1.0, realLocalScore));

      considered.unshift({
        code: geminiCode,
        name: SUBCATEGORY_LOOKUP[geminiCode]?.name || "Unknown",
        weight: realLocalScore,
        is_gemini_prediction: true
      });
      if (considered.length > 5) {
        considered.pop();
      }
    }

    const result = {
      thread_id: threadId,
      raw_query: rawQuery,
      context,

      global_category: lookup.primitive,
      subcategory_code: subCode,
      subcategory_name: lookup.name,

      selected_protocol: subCode,
      confidence_score: considered[0]?.weight || classification.confidence,
      warnings,
      used_services: usedServices,

      routing_tier: routingTier,
      resolution_path: resolutionPath,
      considered_subcategory_weights: considered,

      // legacy fields to keep model/DB happy for now, though model only expects selected_protocol
      validation: validated.validation,
      telemetry: {
        totalMs: tBothDone - tStart,
        searchMs: tSearch - tStart,
        contextMs: tContext - tSearch,
        embeddingMs: tEmbedding - tContext,
        nliMs: tNliDone - tEmbedding,
        geminiMs: tGeminiDone - tNliDone,
        geminiTokens: geminiTokens,
        geminiCostUsd: geminiCostUsd,
      }
    };

    // ================= MONGODB + REDIS =================
    Promise.all([
      ThreadTopic.findOneAndUpdate(
        { thread_id: threadId, raw_query: rawQuery },
        {
          thread_id: threadId,
          raw_query: rawQuery,
          selected_protocol: subCode,
          confidence_score: considered[0]?.weight || classification.confidence,
          validation: validated.validation,
          metadata: searchResults,
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      ),
      this.cacheService.set(cacheKey, result),
    ]).catch((err) =>
      console.warn("[categorize] background write failed:", err),
    );

    // Insert into semantic cache
    this.semanticCacheService.insert(queryEmbedding, result);

    return { source: "pipeline", ...result };
  }
}
