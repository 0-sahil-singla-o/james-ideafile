import { KG_TO_PRIMITIVE_MAP } from "../types/kgMapping";

export class ContextService {
  // Maximum number of search results to consider.
  private readonly MAX_RESULTS = 3;

  // Hard budget for all search context combined (~350 characters total)
  private readonly MAX_TOTAL_WORDS = 100;

  // Maximum words from a single title/snippet.
  private readonly MAX_TITLE_WORDS = 6;
  private readonly MAX_SNIPPET_WORDS = 20;

  // Domains that rarely help semantic classification.
  private readonly NOISE_DOMAINS = [
    "instagram.com",
    "facebook.com",
    "twitter.com",
    "x.com",
    "linkedin.com",
    "pinterest.com",
    "tiktok.com",
    "youtube.com",
    "britannica.com",
  ];

  private normalize(text: string): string {
    return text
      .replace(/\s+/g, " ")
      .replace(/\.\.\./g, "")
      .trim();
  }

  private truncateWords(text: string, maxWords: number): string {
    const cleaned = this.normalize(text);

    const words = cleaned.split(/\s+/);

    if (words.length <= maxWords) {
      return cleaned;
    }

    return words.slice(0, maxWords).join(" ") + "...";
  }

  private cleanTitle(title: string): string {
    return this.truncateWords(
      title
        .replace(/\s*\|\s*.*/, "")
        .replace(
          /\s*-\s*(Wikipedia|Britannica|History\.com|IMDb|Official Site).*$/i,
          "",
        )
        .trim(),
      this.MAX_TITLE_WORDS,
    );
  }

  private cleanSnippet(snippet: string): string {
    return this.truncateWords(snippet, this.MAX_SNIPPET_WORDS);
  }

  private isUsefulResult(result: any): boolean {
    const url = (result.url ?? result.link ?? result.href ?? "").toLowerCase();

    return !this.NOISE_DOMAINS.some((domain) => url.includes(domain));
  }

  private sortResults(results: any[]) {
    return [...results].sort((a, b) => {
      const urlA = (a.url ?? a.link ?? "").toLowerCase();
      const urlB = (b.url ?? b.link ?? "").toLowerCase();

      const score = (url: string) => {
        if (url.includes("wikipedia.org")) return 0;
        if (url.includes(".gov")) return 1;
        if (url.includes(".edu")) return 2;
        return 3;
      };

      return score(urlA) - score(urlB);
    });
  }

  // Build the enriched context using:
  //  1. Google Knowledge Graph (stable, structured entity metadata)
  //  2. Wikipedia summary extract (stable, authoritative — PRIMARY text source)
  //  3. Serper organic titles (fallback only when Wikipedia returns null)
  enrich(query: string, searchData: any, kgResult?: any, wikiResult?: { title: string; description: string | null; extract: string } | null): string {
    let totalWords = 0;
    const finalLines: string[] = [];

    // ⭐️ Priority 1: Knowledge Graph (validated for query relevance) ⭐️
    if (kgResult && kgResult["@type"]) {
      const qTokens = query.toLowerCase().split(/\s+/).filter((t: string) => t.length > 2);
      const kgName = (kgResult.name || "").toLowerCase();
      const isKgRelevant = qTokens.length === 0 || qTokens.some((t: string) => kgName.includes(t)) || kgName.split(/\s+/).some((t: string) => t.length > 2 && query.toLowerCase().includes(t));

      if (isKgRelevant) {
        let typeArray = Array.isArray(kgResult["@type"]) ? kgResult["@type"] : [kgResult["@type"]];
        typeArray = typeArray.filter((t: string) => t !== "Thing");
        const typesStr = typeArray.length > 0 ? ` [${typeArray.join(", ")}]` : "";

        // 🔥 INJECTION: Detect Structural Primitives 🔥
        const mappedPrimitives = new Set<string>();
        for (const t of typeArray) {
          const primitives = KG_TO_PRIMITIVE_MAP[t];
          if (primitives) {
             primitives.forEach(p => mappedPrimitives.add(p));
          }
        }

        if (mappedPrimitives.size > 0) {
          const pArray = Array.from(mappedPrimitives);
          const flag = `[STRUCTURAL DOMAIN: ${pArray.join(" / ")}]`;
          finalLines.push(flag);
          totalWords += flag.split(/\s+/).length;
        }

        const name = kgResult.name || query;
        const desc = kgResult.description ? ` (${kgResult.description})` : "";

        let details = "";
        if (kgResult.detailedDescription?.articleBody) {
          details = ` - ${this.truncateWords(kgResult.detailedDescription.articleBody, 20)}`;
        }

        const kgContext = `[Knowledge Graph] ${name}${desc}${typesStr}${details}`;
        totalWords += kgContext.split(/\s+/).length;
        finalLines.push(kgContext);
      }
    }

    // ⭐️ Priority 2: Wikipedia extract (stable, replaces Serper titles) ⭐️
    if (wikiResult && wikiResult.extract) {
      const remainingBudget = this.MAX_TOTAL_WORDS - totalWords;
      if (remainingBudget > 10) {
        // Build: "[Wikipedia] Apple Inc. - American multinational technology company..."
        const prefix = wikiResult.description
          ? `[Wikipedia] ${wikiResult.title} - ${wikiResult.description} - `
          : `[Wikipedia] ${wikiResult.title} - `;
        const extractWords = this.truncateWords(wikiResult.extract, Math.max(0, remainingBudget - prefix.split(/\s+/).length));
        const wikiLine = `${prefix}${extractWords}`;
        totalWords += wikiLine.split(/\s+/).length;
        finalLines.push(wikiLine);
      }
    }

    // ── Priority 3: Serper titles (fallback — only when Wikipedia is null) ──
    if (!wikiResult) {
      const organicResults = Array.isArray(searchData) ? searchData : (searchData?.organic ?? []);
      const titleLines: string[] = [];

      const filteredResults = this.sortResults(organicResults)
        .filter((result) => this.isUsefulResult(result))
        .slice(0, this.MAX_RESULTS);

      for (const result of filteredResults) {
        const title = this.cleanTitle(result.title ?? "");
        if (!title) continue;

        const lineWords = title.split(/\s+/).length;
        if (totalWords + lineWords > this.MAX_TOTAL_WORDS) break;

        titleLines.push(title);
        totalWords += lineWords;
      }

      if (titleLines.length > 0) {
        finalLines.push("Search Sources: " + titleLines.join(" — "));
      }
    }

    const finalContext = finalLines.join("\n").trim();
    return finalContext || query;
  }
}

// export class ContextService {
//   // Build the Enriched Premise: the raw query plus the top-10 search snippets.
//   // Only clean title + snippet text is extracted (no raw HTML) to keep the
//   // premise inside the cross-encoder's 512-token sequence window.
//   enrich(query: string, results: any[]): string {
//     const snippets = results
//       .slice(0, 2)
//       .map((r, index) => {
//         const title = (r.title ?? "").trim();
//         const snippet = (r.snippet ?? "").trim();
//         const line = [title, snippet].filter(Boolean).join(" — ");
//         return line ? `${index + 1}. ${line}` : "";
//       })
//       .filter(Boolean)
//       .join("\n");

//     return `Original Query: ${query}\n\n${snippets}`;
//   }
// }




// export class ContextService {
//   // Maximum number of search results to consider.
//   private readonly MAX_RESULTS = 3;

//   // Hard budget for all search context combined (~350 characters total)
//   private readonly MAX_TOTAL_WORDS = 100;

//   // Maximum words from a single title/snippet.
//   private readonly MAX_TITLE_WORDS = 6;
//   private readonly MAX_SNIPPET_WORDS = 20;

//   // Domains that rarely help semantic classification.
//   private readonly NOISE_DOMAINS = [
//     "instagram.com",
//     "facebook.com",
//     "twitter.com",
//     "x.com",
//     "linkedin.com",
//     "pinterest.com",
//     "tiktok.com",
//     "youtube.com",
//   ];

//   private normalize(text: string): string {
//     return text
//       .replace(/\s+/g, " ")
//       .replace(/\.\.\./g, "")
//       .trim();
//   }

//   private truncateWords(text: string, maxWords: number): string {
//     const cleaned = this.normalize(text);

//     const words = cleaned.split(/\s+/);

//     if (words.length <= maxWords) {
//       return cleaned;
//     }

//     return words.slice(0, maxWords).join(" ") + "...";
//   }

//   private cleanTitle(title: string): string {
//     return this.truncateWords(
//       title
//         .replace(/\s*\|\s*.*/, "")
//         .replace(
//           /\s*-\s*(Wikipedia|Britannica|History\.com|IMDb|Official Site).*$/i,
//           "",
//         )
//         .trim(),
//       this.MAX_TITLE_WORDS,
//     );
//   }

//   private cleanSnippet(snippet: string): string {
//     return this.truncateWords(snippet, this.MAX_SNIPPET_WORDS);
//   }

//   private isUsefulResult(result: any): boolean {
//     const url = (result.url ?? result.link ?? result.href ?? "").toLowerCase();

//     return !this.NOISE_DOMAINS.some((domain) => url.includes(domain));
//   }

//   private sortResults(results: any[]) {
//     return [...results].sort((a, b) => {
//       const urlA = (a.url ?? a.link ?? "").toLowerCase();
//       const urlB = (b.url ?? b.link ?? "").toLowerCase();

//       const score = (url: string) => {
//         if (url.includes("wikipedia.org")) return 0;
//         if (url.includes(".gov")) return 1;
//         if (url.includes("britannica.com")) return 2;
//         if (url.includes(".edu")) return 3;
//         return 4;
//       };

//       return score(urlA) - score(urlB);
//     });
//   }

//   // Build the enriched context while keeping the total size under the word budget.
//   enrich(query: string, searchData: any, kgResult?: any): string {
//     const snippets: string[] = [];
//     let totalWords = 0;

//     const organicResults = Array.isArray(searchData) ? searchData : (searchData?.organic ?? []);

//     let kgContext = "";

//     // Only use Google Knowledge Graph if available
//     if (kgResult && kgResult["@type"]) {
//       let typeArray = Array.isArray(kgResult["@type"]) ? kgResult["@type"] : [kgResult["@type"]];
//       typeArray = typeArray.filter((t: string) => t !== "Thing");
//       const typesStr = typeArray.length > 0 ? ` [${typeArray.join(", ")}]` : "";

//       const name = kgResult.name || query;
//       const desc = kgResult.description ? ` (${kgResult.description})` : "";

//       let details = "";
//       if (kgResult.detailedDescription?.articleBody) {
//          details = ` - ${this.truncateWords(kgResult.detailedDescription.articleBody, 25)}`;
//       }

//       kgContext = `[Knowledge Graph] ${name}${desc}${typesStr}${details}`;
//       totalWords += kgContext.split(/\s+/).length;
//     }

//     const filteredResults = this.sortResults(organicResults)
//       .filter((result) => this.isUsefulResult(result))
//       .slice(0, this.MAX_RESULTS);

//     for (const result of filteredResults) {
//       const title = this.cleanTitle(result.title ?? "");
//       const snippet = this.cleanSnippet(result.snippet ?? "");

//       const line = title + (snippet ? ` — ${snippet}` : "");

//       const lineWords = line.split(/\s+/).length;

//       // Stop before exceeding the total budget.
//       if (totalWords + lineWords > this.MAX_TOTAL_WORDS) {
//         break;
//       }

//       snippets.push(line);
//       totalWords += lineWords;
//     }

//     const finalLines: string[] = [];

//     if (snippets.length > 0) {
//       finalLines.push(snippets[0]);
//     }

//     if (kgContext) {
//       finalLines.push(kgContext);
//     }

//     if (snippets.length > 1) {
//       finalLines.push(...snippets.slice(1));
//     }

//     let finalContext = `Original Query: ${query}`;
//     if (finalLines.length > 0) {
//        finalContext += "\n\n" + finalLines.join("\n");
//     }

//     return finalContext.trim();
//   }
// }
