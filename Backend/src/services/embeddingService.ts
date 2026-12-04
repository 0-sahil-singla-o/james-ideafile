import { pipeline } from "@xenova/transformers";
import { SubcategoryCodeEnum } from "../validators/categorizerValidator";
import { Category, SUBCATEGORY_LOOKUP } from "../types/category";
import { KG_TO_PRIMITIVE_MAP } from "../types/kgMapping";

export interface EmbeddingClassificationResult {
  category: string;
  confidence: number;
  scores: Record<string, number>;
}

// CATEGORY_DEFINITIONS removed and consolidated into src/types/category.ts

export class EmbeddingService {
  private embedder: any = null;
  private categoryVectors: Map<string, number[]> = new Map();
  private isReady: boolean = false;

  async init(): Promise<void> {
    if (this.isReady) return;

    this.embedder = await pipeline(
      "feature-extraction",
      "Xenova/all-mpnet-base-v2",
    );

    for (const [category, lookup] of Object.entries(SUBCATEGORY_LOOKUP)) {
      if ('longDefinition' in lookup) {
        const textToEmbed = `${lookup.longDefinition} Examples: ${lookup.keywords.join(', ')}`;
        const vector = await this.embed(textToEmbed);
        this.categoryVectors.set(category, vector);
      }
    }

    this.isReady = true;
  }

  async classify(queryOrEmbedding: string | number[], context?: string): Promise<EmbeddingClassificationResult> {
    if (!this.isReady) {
      console.warn("[EmbeddingService] Not ready — falling back.");
      return {
        category: "1A",
        confidence: 0,
        scores: SubcategoryCodeEnum.options.reduce((acc, c) => {
          acc[c] = 0;
          return acc;
        }, {} as Record<string, number>),
      };
    }

    let queryVector: number[];
    if (Array.isArray(queryOrEmbedding)) {
       queryVector = queryOrEmbedding;
    } else {
       const textToEmbed = context?.trim() ? `${queryOrEmbedding} ${context.trim()}` : queryOrEmbedding;
       queryVector = await this.embed(textToEmbed);
    }
    const scored: { category: string; score: number }[] = [];

    for (const [category, vector] of this.categoryVectors.entries()) {
      const score = this.cosine(queryVector, vector);
      scored.push({ category, score });
    }

    scored.sort((a, b) => b.score - a.score);

    const scores = SubcategoryCodeEnum.options.reduce((acc, c) => {
      acc[c] = 0;
      return acc;
    }, {} as Record<string, number>);

    scored.forEach(({ category, score }) => {
      let finalScore = score;
      if (typeof queryOrEmbedding === 'string') {
        const queryLower = queryOrEmbedding.toLowerCase();
        const keywords = SUBCATEGORY_LOOKUP[category]?.keywords || [];
        if (keywords.some(k => {
           const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
           return new RegExp(`\\b${escaped}\\b`, 'i').test(queryLower);
        })) {
           // Gentle boost for exact keyword match to guarantee candidate retrieval without destroying primitive math
           finalScore += 0.15;
        }
      }
      scores[category] = finalScore;
    });

    const top = scored[0];

    return {
      category: top.category,
      confidence: top.score,
      scores,
    };
  }

  async getTopCategories(queryOrEmbedding: string | number[], context?: string, kgResult?: any): Promise<{nliCandidates: {code: string, score: number}[], allScoresNormalized: Record<string, number>}> {
    if (!this.isReady) {
      console.warn("[EmbeddingService] Not ready — fallback to full list.");
      return { nliCandidates: SubcategoryCodeEnum.options.map(code => ({ code, score: 0 })), allScoresNormalized: SubcategoryCodeEnum.options.reduce((acc, c) => ({ ...acc, [c]: 0 }), {}) };
    }

    const NLI_TOP_K_PER_PRIMITIVE = 6;
    const GEMINI_TOP_K_PER_PRIMITIVE = 6;
    const PRIMITIVE_ROUTING_DELTA = 0.25;

    const result = await this.classify(queryOrEmbedding, context);

    // Group scores by primitive
    const primitiveSubcategories: Record<string, { code: string; score: number }[]> = {};
    for (const [code, score] of Object.entries(result.scores)) {
      const lookup = SUBCATEGORY_LOOKUP[code];
      if (!lookup) continue;
      const primitive = lookup.primitive;
      if (!primitiveSubcategories[primitive]) {
        primitiveSubcategories[primitive] = [];
      }
      primitiveSubcategories[primitive].push({ code, score });
    }

    // Calculate Primitive Score = Max + (0.1 * SecondMax)
    const rankedPrimitives = Object.entries(primitiveSubcategories).map(([primitive, items]) => {
      let max = -Infinity;
      let secondMax = -Infinity;
      for (const item of items) {
        if (item.score > max) {
          secondMax = max;
          max = item.score;
        } else if (item.score > secondMax) {
          secondMax = item.score;
        }
      }
      const score = (max === -Infinity ? 0 : max) + (0.1 * (secondMax === -Infinity ? 0 : secondMax));
      return { primitive, score };
    });

    // Sort by score
    rankedPrimitives.sort((a, b) => b.score - a.score);

    const nliPrimitives = [rankedPrimitives[0].primitive];
    for (const candidate of rankedPrimitives.slice(1, 3)) {
      if ((rankedPrimitives[0].score - candidate.score) <= PRIMITIVE_ROUTING_DELTA) {
        nliPrimitives.push(candidate.primitive);
      }
    }

    // Helper to get Top-K subcategories for selected primitives
    const getTopKForPrimitives = (selectedPrimitives: string[], k: number) => {
      const candidates: {code: string, score: number}[] = [];
      for (const primitive of selectedPrimitives) {
        const items = primitiveSubcategories[primitive] || [];
        items.sort((a, b) => b.score - a.score);
        candidates.push(...items.slice(0, k));
      }
      return candidates;
    };

    const nliCandidatesRaw = getTopKForPrimitives(nliPrimitives, NLI_TOP_K_PER_PRIMITIVE);

    // Min-Max Normalize ALL Candidate scores so they are roughly 0-1 for ensembling
    let minScore = Infinity;
    let maxScore = -Infinity;
    const allScored = Object.entries(result.scores);

    allScored.forEach(([code, score]) => {
       if (score < minScore) minScore = score;
       if (score > maxScore) maxScore = score;
    });

    const range = maxScore - minScore || 1; // prevent divide by zero

    const allScoresNormalized: Record<string, number> = {};
    allScored.forEach(([code, score]) => {
        allScoresNormalized[code] = (score - minScore) / range;
    });

    let nliCandidates = nliCandidatesRaw.map(c => ({
       code: c.code,
       score: allScoresNormalized[c.code]
    }));

    // 🔥 INJECTION: Dynamic Primitive Menu via Knowledge Graph 🔥
    if (kgResult && kgResult["@type"]) {
       const types = Array.isArray(kgResult["@type"]) ? kgResult["@type"] : [kgResult["@type"]];
       const mappedPrimitives = new Set<string>();

       for (const t of types) {
          const primitives = KG_TO_PRIMITIVE_MAP[t];
          if (primitives) {
             primitives.forEach(p => mappedPrimitives.add(p));
          }
       }

       if (mappedPrimitives.size > 0) {
          // Grab every category code that belongs to these primitives
          const injectedCodes = Object.values(SUBCATEGORY_LOOKUP)
             .filter(cat => mappedPrimitives.has(cat.primitive))
             .map(cat => cat.code);

          for (const iCode of injectedCodes) {
             // Only add if it's not already in the list
             if (!nliCandidates.some(c => c.code === iCode)) {
                nliCandidates.push({
                   code: iCode,
                   score: allScoresNormalized[iCode] || 0
                });
             }
          }
       }
    }

    // Always guarantee major BRAND subcategories (2D, 2E, 2J, 2K) are included in candidates so Gemini & Local Model can pick them
    const coreBrandCodes = ["2D", "2E", "2J", "2K"];
    for (const bCode of coreBrandCodes) {
      if (!nliCandidates.some(c => c.code === bCode)) {
        nliCandidates.push({
          code: bCode,
          score: allScoresNormalized[bCode] || 0
        });
      }
    }

    return { nliCandidates, allScoresNormalized };
  }

  async generateEmbedding(text: string): Promise<number[]> {
    return this.embed(text);
  }

  private async embed(text: string): Promise<number[]> {
    const output = await this.embedder(text, {
      pooling: "mean",
      normalize: true,
    });
    return Array.from(output.data) as number[];
  }

  private cosine(a: number[], b: number[]): number {
    let dot = 0, magA = 0, magB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      magA += a[i] * a[i];
      magB += b[i] * b[i];
    }
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }
}

export const embeddingService = new EmbeddingService();
