# AGENT.md — james-ideafile

> For AI coding agents. Read this before touching any file.

---

## 1. Project Overview

**ThoughtForm** is a semantic query classification engine. Given a free-text query (e.g. "PlayStation", "climate change", "Taylor Swift"), it routes the query to one of ~120 subcategories across 12 primitive categories (PLACE, BRAND, MEDIA, ASSETS, MATTER, ERA, THEORY, PERSONA, EVENT, PURSUIT, FIELD, TECHNOLOGY).

**Current stage:** In active development — core pipeline is working, UI is functional, several rough edges remain (see §9).

**Pipeline summary (one sentence):** Query → optional Serper web search → context enrichment → MiniLM embedding filter → MobileBERT NLI zero-shot classification → optional Gemini supervisor validation → Redis + MongoDB write → response.

---

## 2. Tech Stack

### Backend (`/Backend`)
| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | (system) |
| Language | TypeScript | ^6.0 |
| Framework | Express | ^5.2 |
| ORM / DB client | Mongoose | ^9.6 |
| Database | MongoDB | (hosted) |
| Cache | Redis (node-redis) | ^6.0 |
| Validation | Zod | ^4.4 |
| HTTP client | Axios | ^1.16 |
| ML — embedding | `@xenova/transformers` MiniLM-L6-v2 | ^2.17 |
| ML — NLI | `@xenova/transformers` MobileBERT-MNLI | ^2.17 |
| AI supervisor | Gemini REST API (via Axios) | gemini-3.5-flash-lite |
| Web search | Serper API (`google.serper.dev`) | — |
| Security | helmet, cors | — |
| Logging | morgan | — |
| Dev runner | ts-node-dev | — |

### Frontend (`/frontend`)
| Layer | Technology | Version |
|---|---|---|
| Language | TypeScript | ~6.0 |
| Framework | React | ^19 |
| Build tool | Vite | ^8 |
| Styling | Tailwind CSS v4 | ^4.3 |
| HTTP client | Axios | ^1.16 |
| Icons | lucide-react | ^1.17 |
| Toast notifications | react-hot-toast | ^2.6 |

---

## 3. Architecture Pattern

### Request flow (end-to-end)

```
Frontend (Home.tsx)
  └─► classification.service.ts   # attaches thread_id (sessionStorage UUID), calls POST /api/classify
        └─► Express Router (/api/classify)
              └─► validateRequest middleware  # Zod: thread_id UUID, raw_query 1–500 chars, use_scraping bool
                    └─► categorizerController.categorize()
                          └─► CategorizerService.categorize()
                                ├─► CacheService.get()           # exact Redis lookup
                                ├─► EmbeddingService.generateEmbedding()
                                ├─► SemanticCacheService.findSimilarTopN()  # ANN in local memory
                                ├─► SearchService.search()       # Serper API (if use_scraping=true)
                                ├─► ContextService.enrich()      # word-budget enrichment
                                ├─► EmbeddingService.getTopCategories()  # MiniLM → top primitives + candidates
                                ├─► ClassificationService.classify()     # MobileBERT NLI cross-encoder
                                ├─► evaluateGeminiBypass()       # heuristic: skip Gemini if confident
                                ├─► GeminiValidationService.validate()   # optional supervisor
                                ├─► ThreadTopic.findOneAndUpdate()  # MongoDB upsert (fire-and-forget)
                                ├─► CacheService.set()           # Redis write (fire-and-forget)
                                └─► SemanticCacheService.insert()        # in-memory + Redis (fire-and-forget)
```

### Invariants that must never be violated

- **The `validateRequest` middleware must always run before any controller.** It is the only input sanitization layer. Never bypass it.
- **`thread_id` must be a valid UUID v4.** The MongoDB index is `{ thread_id: 1, raw_query: 1 }` with `unique: true`. Sending a non-UUID will cause Mongoose validation errors.
- **Cache writes are fire-and-forget — never `await` them in the hot path.** The pipeline must return before cache persistence completes. This is intentional; do not change it to blocking.
- **`embeddingService` must be initialized (`embeddingService.init()`) before the server accepts requests.** It is warmed up in `server.ts` before `app.listen`. Never call `embeddingService` methods before init completes.
- **`getZeroShotClassifier()` returns a singleton promise.** If it fails it resets to `null` to allow retry. Never cache the resolved pipeline value yourself — always go through `getZeroShotClassifier()`.

---

## 4. Folder Structure

```
james-ideafile/
├── Backend/
│   ├── src/
│   │   ├── app.ts                  # Express app: middleware registration order
│   │   ├── server.ts               # Entry point: DB/Redis/model warm-up, then listen
│   │   ├── config/
│   │   │   ├── env.ts              # All env var reads — single source of truth
│   │   │   ├── database.ts         # Mongoose connect (exits on failure)
│   │   │   ├── redis.ts            # Redis client singleton + error handler
│   │   │   ├── nli.ts              # MobileBERT singleton via ESM-safe dynamic import
│   │   │   └── heuristic.ts        # HEURISTIC_CONFIG constants (tuning knobs)
│   │   ├── controllers/
│   │   │   └── categorizerController.ts   # Thin: extracts body, calls service, returns 200
│   │   ├── middleware/
│   │   │   ├── validateRequest.ts  # Zod schema middleware factory
│   │   │   ├── errorMiddleware.ts  # Global Express error handler (4-arg)
│   │   │   └── notFoundMiddleware.ts
│   │   ├── models/
│   │   │   └── categorizerModel.ts # Mongoose: ThreadTopic schema + compound unique index
│   │   ├── routes/
│   │   │   ├── index.ts            # Mounts all routers (currently only /api/classify)
│   │   │   └── categorizerRoutes.ts
│   │   ├── services/
│   │   │   ├── categorizerService.ts      # Orchestrator — owns the entire pipeline
│   │   │   ├── classificationService.ts   # MobileBERT NLI + MiniLM ensemble scoring
│   │   │   ├── embeddingService.ts        # MiniLM embeddings + cosine similarity + category vectors
│   │   │   ├── geminiValidationService.ts # Gemini REST API supervisor with retry logic
│   │   │   ├── contextService.ts          # Word-budget enrichment + noise-domain filtering
│   │   │   ├── searchService.ts           # Serper API wrapper (best-effort, degrades to [])
│   │   │   ├── cacheService.ts            # Redis get/set with graceful error handling
│   │   │   └── semanticCacheService.ts    # In-memory ANN cache backed by Redis persistence
│   │   ├── types/
│   │   │   └── category.ts         # SUBCATEGORY_LOOKUP: ~120 entries, source of truth for all category data
│   │   ├── utils/
│   │   │   ├── AppError.ts         # Custom error class with statusCode
│   │   │   └── asyncHandler.ts     # Express async wrapper that forwards rejections to next()
│   │   └── validators/
│   │       └── categorizerValidator.ts    # Zod schemas: request, SubcategoryCodeEnum, response types
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx                # React entry: StrictMode + ErrorBoundary + Toaster
│   │   ├── App.tsx                 # Thin shell — just renders <Home />
│   │   ├── api/
│   │   │   └── api.ts              # Axios instance with VITE_API_URL baseURL
│   │   ├── services/
│   │   │   └── classification.service.ts  # classifyQuery(), thread_id management, response normalization
│   │   ├── types/
│   │   │   └── classification.ts   # ClassificationResponse, ValidationResult, SubcategoryWeight
│   │   ├── pages/
│   │   │   └── Home.tsx            # Main page: search + toggle + result display logic
│   │   └── components/
│   │       ├── SearchForm.tsx       # Controlled input + submit button
│   │       ├── ResultCard.tsx       # Full result display with confidence bar, candidates, validation badge
│   │       └── ErrorBoundary.tsx    # Class component; catches render crashes, shows retry button
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
├── architecture.md                 # High-level design notes (may be outdated)
├── AGENT.md                        # ← this file
└── extra.ts                        # Scratch/experimental file — not part of the running app
```

---

## 5. Critical Workflows

### Adding a new subcategory or primitive

1. **`Backend/src/types/category.ts`** — Add the entry to `SUBCATEGORY_LOOKUP`. This is the **single source of truth**. Every field (`primitive`, `name`, `shortDefinition`, `longDefinition`, `keywords`) must be populated.
2. **`Backend/src/validators/categorizerValidator.ts`** — Add the new subcategory code to `SubcategoryCodeEnum`. This enum drives: Zod request validation, Mongoose enum constraint, score initialization in classification, and frontend type contracts.
3. **`Backend/src/models/categorizerModel.ts`** — The Mongoose enum is derived from `SubcategoryCodeEnum.options` automatically. No manual change needed here.
4. **Restart the backend** — `embeddingService.init()` pre-computes category vectors at startup from `SUBCATEGORY_LOOKUP`. Without a restart the new category has no vector.
5. **Invalidate Redis cache** — Old cached responses won't have the new category. Set a new `CACHE_VERSION` env var (used by `SemanticCacheService`) to bust the semantic cache namespace.

### Adding a new API endpoint

1. Create a Zod schema in `Backend/src/validators/`.
2. Create the service in `Backend/src/services/`.
3. Create the controller in `Backend/src/controllers/` — keep it thin (extract body, call service, return JSON).
4. Create a route file in `Backend/src/routes/` using `validateRequest(schema)` as middleware.
5. Mount the router in `Backend/src/routes/index.ts`.
6. Add the corresponding type to `frontend/src/types/`.
7. Add a service function to `frontend/src/services/` using the `api` axios instance.

### Tuning the Gemini bypass heuristic

All knobs are in `Backend/src/config/heuristic.ts`. The constants are:
- `BYPASS_THRESHOLD` — combined score needed to skip Gemini
- `ROUTER_AGREEMENT_BONUS` / `ROUTER_DISAGREEMENT_PENALTY` — MiniLM vs MobileBERT agreement
- `DELTA_MULTIPLIER` — weight of confidence gap between top-1 and top-2
- `SHORT_QUERY_PENALTY` — penalty for ≤2-word queries
- `MIN_RAW_CONFIDENCE` / `MIN_DELTA_THRESHOLD` — hard floors that force Gemini

Logic lives in `evaluateGeminiBypass()` in `categorizerService.ts`.

### Running benchmark scripts

```bash
# From /Backend
npx ts-node run_final_benchmark.ts
npx ts-node run_phase2_benchmark.ts
```

These are standalone scripts (not part of the main app) and write results to JSON files in `/Backend`. Do not run them in production environments — they hit the full pipeline including Serper and Gemini APIs.

---

## 6. Environment & Setup

### Backend — Required env vars (`Backend/.env`)

```
PORT=
NODE_ENV=
MONGO_URI=
REDIS_URL=
SERPER_API_KEY=
GEMINI_API_KEY=          # Optional. If empty, Gemini validation step is skipped entirely.
GEMINI_MODEL=            # Optional. Defaults to gemini-2.5-flash-lite (confirm correct name).
CACHE_VERSION=           # Optional. Bump to bust the semantic cache namespace (e.g. v2, v3).
```

> ⚠️ `SERPER_API_KEY` and `MONGO_URI` are required for the pipeline to function. Missing either will cause silent failures deep in the pipeline (no startup error currently — see Known Gotchas).

### Frontend — Required env vars (`frontend/.env`)

```
VITE_API_URL=            # Backend base URL, e.g. http://localhost:5000/api
```

### Local development

```bash
# Terminal 1 — Backend
cd Backend
npm install
npm run dev        # ts-node-dev with --respawn --transpile-only

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev        # Vite dev server

# Required external services (run locally or use hosted):
# - MongoDB instance
# - Redis instance
```

> ⚠️ First startup downloads ~1.6GB of ML model weights from HuggingFace Hub. Ensure sufficient disk space and a stable internet connection. Subsequent startups use the local cache.

---

## 7. Commands Reference

### Backend (`/Backend/package.json`)

| Command | What it does |
|---|---|
| `npm run dev` | Start with ts-node-dev (hot reload, transpile-only mode) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run compiled `dist/server.js` (production) |

### Frontend (`/frontend/package.json`)

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | TypeScript check + Vite production bundle to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint on all source files |

---

## 8. Known Gotchas / Do NOT Do

### 🚫 Never bypass `validateRequest` middleware
The only place `thread_id` and `raw_query` are validated is in `validateRequest(categorizeSchema)`. The controller does not re-validate. Calling a controller directly (e.g. in tests) without this middleware will pass raw unvalidated data into the pipeline.

### 🚫 Never `await` the fire-and-forget writes
`CacheService.set()`, `ThreadTopic.findOneAndUpdate()`, and `SemanticCacheService.insert()` are intentionally unawaited at the end of `categorize()`. Making them blocking adds latency to every request. The pattern is deliberate.

### 🚫 Never call `embeddingService` before `init()` completes
`embeddingService.classify()` and `embeddingService.getTopCategories()` have fallback returns when not ready, but these fallbacks produce dummy data (`category: "1A"`, all scores = 0) that will produce wrong classifications silently. Always ensure server startup sequence completes.

### 🚫 Never import `@xenova/transformers` with a static top-level import in new files
`@xenova/transformers` is ESM-only. The project is `"type": "commonjs"`. Use the dynamic import pattern from `nli.ts`:
```ts
const dynamicImport = new Function("specifier", "return import(specifier)") as ...
```
`embeddingService.ts` already has this bug with a static import — don't replicate it.

### 🚫 Never read env vars with `process.env.X` directly in service files
All env access goes through `Backend/src/config/env.ts`. The only exception in the codebase right now is `database.ts` (a known inconsistency). Do not add more exceptions.

### 🚫 Never add category data outside `category.ts`
Category definitions (`shortDefinition`, `longDefinition`, `keywords`) were consolidated into `src/types/category.ts`. Earlier versions had these inline in service files. Do not re-add them there — the embedding vectors, NLI labels, Gemini prompts, and Mongoose enum all derive from this single file.

### 🚫 Do not use `cors()` without an origin whitelist in production
The current code uses `cors()` with no options, which allows all origins. If you touch CORS config, always pass `{ origin: ... }`.

### 🚫 Do not cache the NLI pipeline value yourself
```ts
// ❌ Wrong
const classifier = await getZeroShotClassifier();
// store classifier for later use

// ✅ Correct
const classifier = await getZeroShotClassifier();
// use immediately, call getZeroShotClassifier() again next time
```
The singleton already handles caching. Storing the resolved value yourself bypasses the retry-on-failure reset logic.

---

## 9. Current State / In-Progress Areas

### Dead code (commented-out blocks left in files)
- [`Backend/src/server.ts`](file:///d:/Projects/james-ideafile/Backend/src/server.ts#L51-L89) — Lines 51–89: old startup code
- [`Backend/src/services/contextService.ts`](file:///d:/Projects/james-ideafile/Backend/src/services/contextService.ts#L115-L133) — Lines 115–133: old `ContextService` implementation
- [`frontend/src/pages/Home.tsx`](file:///d:/Projects/james-ideafile/frontend/src/pages/Home.tsx#L145-L181) — Lines 145–181: old component version

### Known production gaps (from code review)
- CORS has no origin restriction (`app.use(cors())`)
- `uncaughtException` handler logs but does not call `process.exit(1)`
- `MONGO_URI` and `SERPER_API_KEY` have no startup validation — missing vars fail silently
- `asyncHandler` uses `fn: any`; `errorMiddleware` uses `err: any`
- `semanticCacheService.localCache` array is unbounded
- `embeddingService.ts` uses a static `import` of ESM-only package (works in dev, may break in prod build)
- Gemini API key passed as URL query param (appears in server logs)

### Benchmark / research files (not production code)
- `Backend/benchmark.ts`
- `Backend/run_bug_benchmark.ts`
- `Backend/run_final_benchmark.ts`
- `Backend/run_phase2_benchmark.ts`
- `Backend/phase2_benchmark_results.json`
- `Backend/dump_cache.ts`
- `Backend/scratch/` directory
- `extra.ts` at project root

### `crawlService.ts` is a stub
`Backend/src/services/crawlService.ts` (192 bytes) is a near-empty file. It is not imported anywhere in the main app. TODO: confirm if scraping via a crawl service is planned as an alternative to Serper.

---

## 10. When to Ask Before Proceeding

Pause and confirm with a human before making any of the following changes:

- **Any change to `Backend/src/types/category.ts`** — This is the source of truth for all 120 subcategories. Adding, removing, or renaming entries affects the Mongoose enum, Zod enum, embedding vectors, NLI labels, and Gemini prompts simultaneously. A bad entry causes silent misclassification.
- **Any change to `SubcategoryCodeEnum` in `categorizerValidator.ts`** — Changing codes breaks the MongoDB `selected_protocol` enum constraint on existing data, the `SUBCATEGORY_LOOKUP` key lookups, and the frontend type contracts.
- **MongoDB schema changes (`categorizerModel.ts`)** — The `{ thread_id, raw_query }` unique index is load-bearing (prevents race-condition duplicates). Dropping or changing it risks data integrity issues.
- **Redis cache invalidation strategy** — Bumping `CACHE_VERSION` in production will cause a cold-start cache miss storm. Coordinate with team.
- **Changing the heuristic bypass constants (`heuristic.ts`)** — These thresholds determine when Gemini is called. Getting them wrong either wastes API quota (too low) or silently degrades classification accuracy (too high). Run benchmarks first.
- **Any change to CORS, Helmet, or auth middleware in `app.ts`** — Security-layer changes.
- **Changing the MongoDB connection or Mongoose model name** — `model("ThreadTopic", ...)` maps to a MongoDB collection. Renaming it orphans existing data.
- **Touching `embeddingService.init()`** — Category vectors are computed once at startup. Any change to which text is embedded, or which model is used, invalidates the semantic cache and changes classification behavior globally.
