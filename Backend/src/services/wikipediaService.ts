import axios from "axios";
import { redisClient } from "../config/redis";

export interface WikiSummary {
  title: string;
  description: string | null;
  extract: string;
}

// 30 days — Wikipedia article intros are extremely stable for well-known entities
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30;

/**
 * Two-key caching strategy to avoid duplicate storage:
 *
 *  Key 1 — Page data  (wiki:page:{canonicalTitle})
 *    ↳ Stores the full WikiSummary JSON (~600 bytes)
 *    ↳ Shared across ALL queries that resolve to the same Wikipedia article
 *    ↳ e.g. "apple", "apple inc", "apple company" all point to one entry
 *
 *  Key 2 — Query pointer  (wiki:query:{rawQuery})
 *    ↳ Stores only the canonical title string (~20 bytes)
 *    ↳ Acts as a lightweight lookup: rawQuery ↳ page title ↳ page data
 *
 * Memory savings:
 *   Old: 3 queries × 600 bytes = 1,800 bytes for same article
 *   New: 3 pointers × 20 bytes + 1 page × 600 bytes = 660 bytes
 */

export class WikipediaService {
  async search(query: string): Promise<WikiSummary | null> {
    const normalizedQuery = query.toLowerCase().trim();
    const queryKey = `wiki:query:${normalizedQuery}`;

    // ⚡️ Step 1: Check if this query already has a pointer in Redis ⚡️
    try {
      const cachedTitle = await redisClient.get(queryKey);
      if (cachedTitle) {
        // We know the canonical title — look up the page data directly
        const pageKey = `wiki:page:${cachedTitle}`;
        const cachedPage = await redisClient.get(pageKey);
        if (cachedPage) {
          return JSON.parse(cachedPage) as WikiSummary;
        }
        // Page data expired but pointer still exists — fall through to re-fetch
      }
    } catch {
      // Redis unavailable — continue to live fetch
    }

    // ⚡️ Step 2: Call Wikipedia REST API ⚡️
    try {
      const encoded = encodeURIComponent(query.trim());
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;

      const response = await axios.get(url, {
        timeout: 8000,
        headers: {
          // Wikipedia asks for a descriptive User-Agent
          "User-Agent": "IdeafileCategorizerBot/1.0 (context enrichment; non-commercial)",
        },
      });

      const data = response.data;

      // Disambiguation pages are not useful — they have type "disambiguation"
      if (data.type === "disambiguation") {
        return null;
      }

      const result: WikiSummary = {
        title: data.title ?? query,
        description: data.description ?? null,
        extract: data.extract ?? "",
      };

      // ⚡️ Step 3: Store using two-key strategy ⚡️
      try {
        const pageKey = `wiki:page:${result.title}`;

        // Key 1 — Full page data (shared by all queries that resolve here)
        await redisClient.set(pageKey, JSON.stringify(result), {
          EX: CACHE_TTL_SECONDS,
        });

        // Key 2 — Lightweight pointer: this query ↳ canonical title (~20 bytes)
        await redisClient.set(queryKey, result.title, {
          EX: CACHE_TTL_SECONDS,
        });
      } catch {
        // Redis write failure is non-fatal — result still returned
      }

      return result;
    } catch (error: any) {
      // 404 = page not found or not a named entity — expected for obscure queries
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      const reason = axios.isAxiosError(error)
        ? `${error.code ?? "ERR"} ${error.message}`
        : String(error);
      console.warn(`[wikipediaService] fetch failed for "${query}": ${reason}`);
      return null; // Non-fatal — contextService falls back to Serper titles
    }
  }
}
