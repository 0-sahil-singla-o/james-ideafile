# ThoughtForm Categorizer — Project Brief & System Flow

## 1. Executive Overview

**ThoughtForm Categorizer** is a hybrid AI intent-and-topic classification engine. Given any user query (single keywords, brand names, phrases, or multi-word topics), it classifies the query into a standardized **12-Primitive, 114-Subcategory Taxonomy** with calibrated confidence weights, resolution paths, and per-request telemetry.

Rather than sending every query directly to a large language model (LLM), the backend (`Backend/src/services/categorizerService.ts`) routes requests through a **multi-stage pipeline**:

1. **Two-Layer Caching (Exact + Semantic)** for instant, zero-LLM-cost repeat or closely related lookups.
2. **Real-Time Entity Enrichment** (Google Knowledge Graph, Wikipedia, and fallback Serper search) to disambiguate short or polysemous terms.
3. **Local AI Models** (`@xenova/transformers` running ONNX Runtime in Node.js) for fast semantic candidate filtering and zero-shot cross-encoder scoring.
4. **Heuristic Confidence Gate & Gemini Supervisor** triggered selectively on ambiguous, conflicting, or low-confidence cases, backed by **Gemini Explicit Context Caching** and **62 deterministic ontological tie-breaker rules**.

---

## 2. The Taxonomy Structure

Every query is classified into **1 of 12 Global Primitives**, and further pinned to **1 of 114 Subcategories** (defined in `Backend/src/validators/categorizerValidator.ts` and `Backend/src/types/category.ts`):

| Primitive | Subcategories | Codes | Scope |
| :--- | :---: | :--- | :--- |
| **PLACE** | 6 | `1A–1F` | Cities, natural landmarks, domestic spaces, countries, celestial bodies, civic venues |
| **BRAND** | 12 | `2A, 2C–2E, 2H–2O` | Luxury, automotive, corporate/B2B, sports, food/beverage, retail, media, tech, housewares |
| **MEDIA** | 6 | `3A–3C, 3E–3G` | Literature, film/TV, music, video games, digital creators, folklore/mythology |
| **ASSETS** | 6 | `4A–4F` | Equities, real estate, commodities, alternative/digital holdings, IP, luxury collectibles |
| **MATTER** | 6 | `5A–5F` | Raw materials, organic biomass, chemicals, engineered goods, non-solid/atmospheric states |
| **ERA** | 7 | `7A–7G` | Decades, historical epochs, aesthetics, cultural moods, subcultures, life stages, movements |
| **THEORY** | 7 | `8A–8G` | Philosophies, law, ethics, emotional/somatic states, cognitive bias, frameworks, idioms |
| **PERSONA** | 14 | `9A–9C, 9F–9K, 9N–9R` | Skilled labor, archetypes, curators, actors, musicians, athletes, executives, politicians, etc. |
| **EVENT** | 6 | `10A–10C, 10E–10G` | Ticketed shows, celebrations, operations/mobilizations, natural disasters, wars |
| **PURSUIT** | 23 | `11A–11T, 11BB, 11CC, 11EE` | Sports, recreation, crafts, performing arts, collecting, languages, writing, bio-wellness, etc. |
| **FIELD** | 12 | `12A–12L` | Natural sciences, social sciences, math, humanities, applied fields, history, governance, economics |
| **TECHNOLOGY** | 9 | `13A–13I` | Software/code, consumer hardware, AI/ML, cloud/cybersecurity, robotics, web, Web3, workflows |

---

## 3. End-to-End Request Flow

### API Entry Point
- **Classification Endpoint:** `POST /api/classify` (`Backend/src/routes/index.ts`, `Backend/src/routes/categorizerRoutes.ts`, `Backend/src/controllers/categorizerController.ts`)
- **Health Check:** `GET /api/health` (`Backend/src/app.ts`)
- **Validated Request Payload (`categorizeSchema`):**
  - `thread_id`: UUID string
  - `raw_query`: Trimmed string (1–500 characters, must contain at least one alphanumeric character)
  - `use_scraping`: Optional boolean (defaults to `true`)

```text
Client Request: POST /api/classify { thread_id, raw_query, use_scraping }
   │
   ▼
[Stage 1] Two-Tier Cache Lookup (Redis Exact Cache → Vector Semantic Cache)
   │  └─ Validated Hit? ──► Return immediately (source: "cache" or "semantic-cache-validated")
   ▼ (Cache Miss)
[Stage 2] Live Context Enrichment (Google Knowledge Graph + Wikipedia; Serper fallback)
   │  └─ Produces compact ≤100-word context + [STRUCTURAL DOMAIN: ...] hints
   ▼
[Stage 3] Local Embedding Router (Xenova/all-mpnet-base-v2)
   │  └─ Narrows 114 subcategories to top primitive candidates + KG injections + core BRAND codes
   ▼
[Stage 4] Local Zero-Shot NLI Cross-Encoder (Xenova/mobilebert-uncased-mnli)
   │  └─ Scores candidates with domain-aware templates (50% NLI + 50% Embedding ensemble)
   ▼
[Stage 5] Heuristic Confidence Gate (evaluateGeminiBypass)
   │  ├─ Passes strict bypass rules? ──► Tier 3: Return local prediction ($0 Gemini cost)
   │  └─ Escalated? ──────────────────► Tier 4: Gemini Supervisor (Explicit Context Cache)
   │                                       ├─ Step 1: Scan 62 Tie-Breaker Rules
   │                                       ├─ Step 2: Audit Local Suggestion + Context
   │                                       └─ Step 3: Full 114-Taxonomy Fallback
   │                                       └─ (If Gemini picks missed code → anchored micro-classification)
   ▼
[Stage 6] Persistence & Response
   └─ Return JSON result + telemetry; save asynchronously to MongoDB & Redis Caches
```

---

### Stage-by-Stage Technical Breakdown

#### Stage 1: Two-Tier Caching
1. **Exact Match Cache (`Backend/src/services/cacheService.ts`):**
   - Checks Redis for `categorize:<raw_query.toLowerCase()>` (24-hour TTL).
   - Best-effort: if Redis experiences a transient error, it degrades gracefully to a cache miss without failing the request.
   - If found, returns immediately with `source: "cache"`.
2. **Semantic Vector Cache (`Backend/src/services/semanticCacheService.ts`):**
   - Embeds `raw_query` using `Xenova/all-mpnet-base-v2` and compares it against cached entries (`semcache:v1:*`, 7-day TTL, preloaded into memory).
   - Retrieves up to 5 hits within cosine distance `<= 0.70`, verifies that the cached item's `global_category` matches one of the current query's top embedding primitives, and computes a composite score:
     - `0.4 * semanticScore + 0.3 * primitiveMatch + 0.3 * lexicalScore`
   - Accepts a cache hit only if `compositeScore >= 0.85` (for `<= 2` word queries) or `>= 0.82` (for longer queries), returning `source: "semantic-cache-validated"`.

#### Stage 2: Live Context Enrichment (`Backend/src/services/contextService.ts`)
- When `use_scraping` is `true`, calls **Google Knowledge Graph** and **Wikipedia** concurrently via `Promise.allSettled`.
- **Serper** (live Google web search) runs **only as a fallback** if Wikipedia returns no article summary (`!wikiResult`), keeping external search API costs low.
- `ContextService.enrich()` cleans and prioritizes the evidence:
  - Filters out noisy social/reference domains (`instagram.com`, `facebook.com`, `x.com`, `linkedin.com`, `tiktok.com`, `youtube.com`, `britannica.com`, etc.).
  - Validates Knowledge Graph relevance against query tokens and maps `@type` attributes to `[STRUCTURAL DOMAIN: ...]` primitive flags via `Backend/src/types/kgMapping.ts`.
  - Appends the Wikipedia summary (or fallback Serper titles/snippets) within a strict **100-word total budget**.

#### Stage 3: Local Embedding Router (`Backend/src/services/embeddingService.ts`)
- Uses `Xenova/all-mpnet-base-v2` (warm-loaded at server startup in `Backend/src/server.ts`).
- Precomputes vector embeddings for all 114 subcategory `longDefinition + keywords` entries.
- Scores `raw_query + context` via cosine similarity, applying a `+0.15` boost for exact keyword boundary matches.
- Ranks the 12 Global Primitives using `Max + 0.1 * SecondMax`, selects the top 1–3 primitives within a `0.25` delta, extracts the top 6 subcategories per selected primitive, min-max normalizes all scores (`0–1`), injects all subcategories matching any Knowledge Graph `@type` primitives, and ensures core BRAND buckets (`2D`, `2E`, `2J`, `2K`) remain in the candidate list.

#### Stage 4: Local Zero-Shot NLI Cross-Encoder (`Backend/src/services/classificationService.ts`, `Backend/src/config/nli.ts`)
- Evaluates the narrowed candidate pool using full-precision (`quantized: false`) `Xenova/mobilebert-uncased-mnli` with the premise capped at 1,000 characters.
- Uses primitive-specific hypothesis templates (e.g., `"This text is about the brand or company {}."` for `BRAND`) when candidates share a primitive, or `"This text is about {}."` (`DEFAULT`) when candidates span multiple primitives.
- Blends scores (`50%` MobileBERT NLI + `50%` normalized MiniLM/Embedding score, with a `-0.10` calibration adjustment on `PURSUIT` subcategories) to select the top local prediction, confidence, and `delta` (`topConfidence - secondConfidence`).

#### Stage 5: Heuristic Confidence Gate & Gemini Supervisor
1. **Confidence Gate (`evaluateGeminiBypass` in `categorizerService.ts` + `Backend/src/config/heuristic.ts`):**
   Determines whether the local prediction can bypass Gemini (`Tier 3`) or must escalate (`Tier 4`). Gemini supervision is triggered immediately if any of these conditions occur:
   - Local NLI primitive contradicts the Google Knowledge Graph `[STRUCTURAL DOMAIN]` (`hasKnowledgeGraphConflict`).
   - Embedding Router and NLI disagree on the Global Primitive (`!isPrimitiveAgreed`).
   - Query contains academic framing (`discipline|scholarship|curriculum|academic department|faculty of`) while the local model did not pick `FIELD`.
   - `topConfidence < 0.85` or `delta < 0.25`.
   - Short query (`<= 3` words) has `topConfidence < 0.98`.
   - Combined heuristic score (`topConfidence + 0.2 * delta + routerBonusOrPenalty + shortQueryPenalty`) is below `0.85`.
2. **Gemini Validation & Explicit Context Caching (`Backend/src/services/geminiValidationService.ts`, `Backend/src/services/cacheManager.ts`):**
   - Uses Gemini Context Caching (`cachedContents`) to cache the static system instructions—containing the **62 Tie-Breaker Rules** (`Backend/src/config/tieBreakers.ts`) and full **114-subcategory taxonomy**—in Gemini's cache and track the cache ID in Redis.
   - Executes a strict 3-step classification algorithm (`temperature: 0.0`):
     - **Step 1:** Scan the 62 Tie-Breaker Rules (e.g., Brand vs. Common Noun homonyms, Physical Matter vs. Tech Platforms, Venues vs. Shows, Academic Fields vs. Hobbies).
     - **Step 2:** Audit the `[LOCAL MODEL SUGGESTION]` against Knowledge Graph and Search Context.
     - **Step 3:** Fall back to the full 114-subcategory taxonomy if Steps 1 and 2 are inconclusive.
   - Includes a runtime `thinkingLevel` fallback chain (`MINIMAL` → `LOW` → omitted) and automatic cache rebuild on 400/404 cache expiration.
3. **Anchored Micro-Classification:**
   - If Gemini overrides the local prediction with a code that was not scored in the initial NLI candidate pool, `CategorizerService` runs a fast secondary NLI pass over the top competitors + Gemini's chosen code so all returned `considered_subcategory_weights` stay calibrated.

#### Stage 6: Persistence & API Response
- **Async Persistence:** Saves the record to **MongoDB** (`ThreadTopic` in `Backend/src/models/categorizerModel.ts`), writes to the **Redis exact cache**, and inserts the query embedding + payload into the **Semantic cache**.
- **Response Fields:**
  - `global_category`, `subcategory_code`, `subcategory_name`, `confidence_score`
  - `routing_tier` (`Tier 3` or `Tier 4`), `resolution_path`, `validation` (`verified`, `corrected`, or `skipped`)
  - `considered_subcategory_weights` (top 5 ranked candidates)
  - `used_services`, `warnings`, `context`
  - `telemetry` (`totalMs`, `searchMs`, `contextMs`, `embeddingMs`, `nliMs`, `geminiMs`, `geminiTokens`, `geminiCostUsd`)

---

## 4. Technology & Deployment Stack

- **Backend API:** Node.js, TypeScript, Express 5, Zod, Mongoose, `node-redis` (`Backend/package.json`)
- **Local ML Models:** `@xenova/transformers` (`Xenova/all-mpnet-base-v2` & `Xenova/mobilebert-uncased-mnli`)
- **Supervisor LLM:** Google Gemini API (`geminiValidationService.ts`) with Explicit Context Caching
- **Frontend UI:** React 19, Vite, Tailwind CSS (`frontend/package.json`, `frontend/src/pages/Home.tsx`)
- **Databases & Caching:** Redis 7 (Exact Cache, Semantic Cache, Gemini Cache tracking) and MongoDB 7 (query/thread logs)
- **Containerization:** Docker & Docker Compose (`Backend/Dockerfile` using `node:20-slim`, `docker-compose.yml` running `thoughtform-backend`, `thoughtform-redis`, and `thoughtform-mongo`)
