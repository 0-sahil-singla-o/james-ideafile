# ThoughtForm Categorizer — Complete System Workflow (`system.md`)

This document explains the complete end-to-end workflow of **ThoughtForm Categorizer**, detailing how every incoming user query is validated, cached, enriched, scored locally, supervised by Gemini when needed, and persisted.

---

## 1. System Overview & Taxonomy

ThoughtForm Categorizer maps any unstructured search query (single word, brand name, entity, or multi-word phrase) into a canonical **12-Primitive, 114-Subcategory Taxonomy** defined in `Backend/src/validators/categorizerValidator.ts` and `Backend/src/types/category.ts`:

| Global Primitive | Subcategory Range | Count | Scope |
| :--- | :--- | :---: | :--- |
| **PLACE** | `1A – 1F` | 6 | Cities, natural landmarks, domestic spaces, nations/borders, celestial bodies, civic venues |
| **BRAND** | `2A, 2C – 2E, 2H – 2O` | 12 | Luxury, automotive, corporate/B2B, sports, food/beverage, retail, media, tech, housewares |
| **MEDIA** | `3A – 3C, 3E – 3G` | 6 | Literature, film/TV, music, video games, digital creators/podcasts, folklore & myths |
| **ASSETS** | `4A – 4F` | 6 | Equities, real estate, commodities, alternative/digital holdings, IP, luxury collectibles |
| **MATTER** | `5A – 5F` | 6 | Raw minerals, organic biomass, chemicals, engineered materials, gases/atmospheric states, biological matter |
| **ERA** | `7A – 7G` | 7 | Decades, historical eras, aesthetics, cultural moods, subcultures, life stages, movements |
| **THEORY** | `8A – 8G` | 7 | Philosophies, law, ethics, emotional/somatic states, cognitive biases, frameworks, idioms |
| **PERSONA** | `9A – 9C, 9F – 9K, 9N – 9R` | 14 | Skilled labor, archetypes, curators, actors, musicians, athletes, executives, politicians, activists, scientists, writers |
| **EVENT** | `10A – 10C, 10E – 10G` | 6 | Scheduled shows, celebrations, operations/mobilizations, natural disasters, human disasters, wars |
| **PURSUIT** | `11A – 11T, 11BB, 11CC, 11EE` | 23 | Competitive sports, recreation, crafts, performing arts, collecting, gardening, gaming, languages, writing, home DIY, bio-wellness |
| **FIELD** | `12A – 12L` | 12 | Natural sciences, social sciences, math, humanities, applied fields, history, governance, space, agriculture, communication, macroeconomics |
| **TECHNOLOGY** | `13A – 13I` | 9 | Software/code, consumer hardware, AI/ML, cloud/cybersecurity, robotics, web/APIs, digital assets, DIY hardware, workflows |

---

## 2. End-to-End Request Lifecycle

When a client sends a query to `POST /api/classify` (`{ thread_id, raw_query, use_scraping }`), the orchestrator in `Backend/src/services/categorizerService.ts` executes the following stages sequentially:

```text
Incoming Query ("apple", "steam", "machine learning", ...)
   │
   ▼
[Stage 0] Input Validation (Zod Schema)
   │
   ▼
[Stage 1] Two-Tier Cache Check
   │  ├─ 1A. Redis Exact Cache Hit ───────────────► Return immediately (source: "cache")
   │  └─ 1B. Semantic Vector Cache Validated Hit ─► Return immediately (source: "semantic-cache-validated")
   ▼ (Cache Miss)
[Stage 2] Live Context Enrichment (when use_scraping = true)
   │  ├─ Parallel: Google Knowledge Graph + Wikipedia Summary
   │  ├─ Fallback: Serper Web Search (only if Wikipedia returned no summary)
   │  └─ Output: Compact ≤100-word context + [STRUCTURAL DOMAIN: ...] hints
   ▼
[Stage 3] Local Stage 1 — Semantic Embedding Router (Xenova/all-mpnet-base-v2)
   │  └─ Narrows 114 subcategories to top primitive candidates + KG injections + core BRAND codes
   ▼
[Stage 4] Local Stage 2 — Zero-Shot NLI Cross-Encoder (Xenova/mobilebert-uncased-mnli)
   │  └─ Scores candidates against domain-aware hypothesis templates (50% NLI + 50% Embedding)
   ▼
[Stage 5] Heuristic Confidence Gate (evaluateGeminiBypass)
   │  ├─ Passes all safety thresholds? ──► Tier 3: Return local classification ($0 Gemini cost)
   │  └─ Escalated? ─────────────────────► Tier 4: Gemini Supervisor (Explicit Context Cache)
   │                                          ├─ Step 1: Scan 62 Ontological Tie-Breaker Rules
   │                                          ├─ Step 2: Audit Local Prediction + Context
   │                                          └─ Step 3: Full 114-Subcategory Taxonomy Fallback
   │                                          └─ (If overridden to missed code → Anchored Micro-Classification)
   ▼
[Stage 6] Persistence, Caching & API Response
   └─ Async write to MongoDB (ThreadTopic), Redis Exact Cache, and Semantic Cache; return JSON + Telemetry
```

---

## 3. Detailed Stage-by-Stage Breakdown

### Stage 0: Request Validation (`Backend/src/validators/categorizerValidator.ts`)
- Requests arrive at `POST /api/classify` (`Backend/src/routes/categorizerRoutes.ts` → `categorizerController.ts`).
- `categorizeSchema` enforces:
  - `thread_id`: valid UUID string
  - `raw_query`: trimmed string (1–500 chars) containing at least one alphanumeric character
  - `use_scraping`: optional boolean (defaults to `true`)

---

### Stage 1: Two-Tier Caching (`cacheService.ts` & `semanticCacheService.ts`)

1. **Exact Match Cache (`CacheService`):**
   - Checks Redis for the key `categorize:<raw_query.toLowerCase()>`.
   - Standard TTL is **24 hours** (`86400` seconds).
   - Designed for graceful degradation: if Redis encounters a transient connection error, the request bypasses cache without failing.
   - On a hit, returns immediately with `source: "cache"`.

2. **Semantic Vector Similarity Cache (`SemanticCacheService`):**
   - Embeds `raw_query` using the local `Xenova/all-mpnet-base-v2` model and scans cached vectors (`semcache:v1:*`, 7-day TTL, preloaded into memory).
   - Collects up to 5 candidates within a broad cosine distance of `<= 0.70`.
   - To avoid false positives on ambiguous terms or homonyms, every candidate hit must pass **both** validation checks:
     - **Strict Primitive Agreement:** The cached item's `global_category` must match one of the top embedding primitives for the incoming query.
     - **Composite Score Threshold:** Computes:
       $$\text{Composite Score} = 0.4 \times \text{Semantic Similarity} + 0.3 \times \text{Primitive Match} + 0.3 \times \text{Jaccard Word Overlap}$$
       The hit is accepted only if the composite score is `>= 0.85` (for 1–2 word queries) or `>= 0.82` (for 3+ word queries).
   - On a validated hit, returns immediately with `source: "semantic-cache-validated"`.

---

### Stage 2: Live Context Enrichment (`contextService.ts`)

Short queries (1–3 words) often carry multiple meanings (e.g., *"apple"* as fruit vs. Apple Inc., *"steam"* as vapor vs. gaming platform). When `use_scraping` is enabled:

1. **Parallel Primary Lookup:** Calls **Google Knowledge Graph API** (`knowledgeGraphService.ts`) and **Wikipedia REST/Search API** (`wikipediaService.ts`) concurrently via `Promise.allSettled`.
2. **Cost-Saving Search Fallback:** Calls **Serper** (`searchService.ts`) **only if Wikipedia returns no summary** (`!wikiResult`), keeping paid search usage near zero.
3. **Noise Filtering & Context Compression (`ContextService.enrich()`):**
   - Strips noisy social/commercial domains (`instagram.com`, `facebook.com`, `x.com`, `linkedin.com`, `pinterest.com`, `tiktok.com`, `youtube.com`, `britannica.com`).
   - Validates that the Knowledge Graph entity name shares token overlap with `raw_query`.
   - Maps Knowledge Graph `@type` entries via `Backend/src/types/kgMapping.ts` into explicit structural primitive hints (e.g., `[STRUCTURAL DOMAIN: BRAND]`).
   - Combines Knowledge Graph metadata and the Wikipedia lead extract (or up to 3 fallback Serper titles/snippets) within a strict **100-word budget**.

---

### Stage 3: Local Stage 1 — Semantic Embedding Router (`embeddingService.ts`)

- At server startup (`Backend/src/server.ts`), `Xenova/all-mpnet-base-v2` is warm-loaded and precomputes vector embeddings for all 114 subcategory definitions (`longDefinition + keywords`).
- For each uncached query:
  1. Embeds `raw_query + context` and computes cosine similarity against all 114 subcategory vectors.
  2. Applies a `+0.15` boost to any subcategory whose keyword list matches whole-word boundaries in `raw_query`.
  3. Ranks the 12 Global Primitives using `Max + (0.1 * SecondMax)`.
  4. Selects the top primitive plus up to 2 runner-up primitives within a `0.25` score delta (`PRIMITIVE_ROUTING_DELTA`), pulling the Top 6 subcategories from each selected primitive.
  5. Min-max normalizes all subcategory scores into `[0, 1]`.
  6. **Dynamic Knowledge Graph Injection:** Injects all subcategories belonging to any primitive mapped from Google Knowledge Graph `@type`.
  7. **Core Brand Protection:** Ensures major brand codes (`2D`, `2E`, `2J`, `2K`) are always included in the candidate pool so they are never prematurely pruned.

---

### Stage 4: Local Stage 2 — Zero-Shot NLI Cross-Encoder (`classificationService.ts`, `nli.ts`)

- Evaluates only the narrowed candidate pool from Stage 3 using full-precision (`quantized: false`) **`Xenova/mobilebert-uncased-mnli`** (warm-loaded at boot).
- Builds a premise (`Topic: "<raw_query>". Context: <context>`) capped at **1,000 characters** to fit MobileBERT's 512-token limit.
- Applies domain-specific hypothesis phrasing (e.g., `"This text is about the brand or company {}."` for `BRAND`) when all candidates share one primitive, or `"This text is about {}."` (`DEFAULT`) when candidates span multiple primitives.
- Computes a **50% MobileBERT NLI + 50% normalized Embedding** ensemble score (applying a `-0.10` calibration offset to `PURSUIT` categories), producing the top local prediction, `topConfidence`, and `delta` (`topConfidence - secondConfidence`).

---

### Stage 5: Heuristic Confidence Gate & Gemini Supervisor

#### 5A. Heuristic Escalation Gate (`evaluateGeminiBypass` in `categorizerService.ts`, `heuristic.ts`)
Decides whether the local ensemble result is safe to return directly (**Tier 3**) or must be reviewed by Gemini (**Tier 4**). Escalation to Gemini is triggered immediately if **any** of the following apply:
1. **Knowledge Graph Conflict:** Local NLI primitive contradicts the Knowledge Graph `[STRUCTURAL DOMAIN]`.
2. **Inter-Model Disagreement:** Embedding Router's top primitive and NLI's top primitive disagree.
3. **Academic Framing Guard:** Query matches `\b(discipline|scholarship|curriculum|academic department|faculty of)\b` while the local model did not select `FIELD`.
4. **Low Raw Certainty or Tight Margin:** `topConfidence < 0.85` or `delta < 0.25`.
5. **Short-Query Safeguard:** Queries of `<= 3` words require `topConfidence >= 0.98` to bypass Gemini.
6. **Combined Heuristic Score Check:** `topConfidence + (0.2 * delta) + routerBonusOrPenalty + shortQueryPenalty < 0.85`.

#### 5B. Gemini Validation & Explicit Context Caching (`geminiValidationService.ts`, `cacheManager.ts`)
When escalated (`Tier 4`), Gemini runs with `temperature: 0.0` against an **Explicit Context Cache** (`cachedContents`) managed in Redis with a SHA-256 payload hash and single-flight lock:
- The cached payload contains the **62 Ontological Tie-Breaker Rules** (`Backend/src/config/tieBreakers.ts`) and all **114 taxonomy definitions**.
- Gemini executes a strict 3-step algorithm:
  - **Step 1 (Highest Priority):** Scan the 62 Tie-Breaker Rules (resolving collisions such as eponymous brands vs. common nouns, physical thermodynamic states vs. tech platforms, civic venues vs. curatorial roles, academic fields vs. personal pursuits, etc.).
  - **Step 2:** Audit the `[LOCAL MODEL SUGGESTION]` against the Knowledge Graph and Search Context.
  - **Step 3:** Fall back to the full 114-category taxonomy only if Steps 1 and 2 are inconclusive.
- Built-in resilience includes a `thinkingLevel` fallback chain (`MINIMAL` → `LOW` → omitted) and automatic cache rebuilding if a 400/404 cache expiration occurs.

#### 5C. Anchored Micro-Classification
If Gemini overrides the local prediction with a subcategory code that was not in Stage 3's initial shortlist, `CategorizerService` executes a fast targeted NLI pass over the top competitors plus Gemini's selected code so all returned `considered_subcategory_weights` remain mathematically calibrated.

---

### Stage 6: Response, Telemetry & Background Persistence

1. **Structured API Response:**
   Returns `global_category`, `subcategory_code`, `subcategory_name`, `confidence_score`, `routing_tier` (`Tier 3` or `Tier 4`), `resolution_path`, top 5 `considered_subcategory_weights`, `validation` (`verified`, `corrected`, or `skipped`), `used_services`, `warnings`, `context`, and `telemetry` (`totalMs`, `searchMs`, `contextMs`, `embeddingMs`, `nliMs`, `geminiMs`, `geminiTokens`, `geminiCostUsd`).
2. **Asynchronous Storage:**
   - **MongoDB (`ThreadTopic` in `Backend/src/models/categorizerModel.ts`):** Upserts the query, assigned code, confidence, and validation record.
   - **Redis Exact Cache & Semantic Cache:** Stores the response payload and embedding vector for future requests.
