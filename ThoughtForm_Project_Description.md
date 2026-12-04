# ThoughtForm Categorizer: Project Description

**Hybrid local-and-LLM semantic classification, context-grounded disambiguation, and cost-optimized taxonomy routing platform**

### Short Description

ThoughtForm Categorizer is an end-to-end AI query and topic classification platform. It evaluates incoming queries through a two-layer caching system, enriches ambiguous terms with live entity knowledge, runs dual local transformer models for fast candidate scoring, and selectively escalates edge cases to a rule-governed Gemini supervisor backed by context caching—delivering accurate, low-latency classifications across a 12-domain, 114-subcategory taxonomy.

### Overview

Organizations building search, recommendation, or analytics workflows often struggle with query classification: simple keyword rules break on homonyms and short phrases (such as distinguishing a global brand from an everyday noun), while routing every single request straight to a cloud LLM creates high latency and unpredictable API bills. ThoughtForm Categorizer replaces that trade-off with a tiered hybrid pipeline. Routine and semantically similar queries are served instantly from cache, clear queries are resolved locally on-server at zero LLM API cost, and only genuinely ambiguous or conflicting terms trigger external AI verification governed by deterministic ontological rules.

### What It Does

- **Serves Instant Exact & Semantic Cache Hits:** Checks an exact-match Redis cache and an in-memory/Redis vector semantic cache validated with primitive-domain agreement and lexical overlap, returning repeat or closely matching queries in milliseconds at zero API cost.
- **Disambiguates Terms with Live Entity Context:** Queries Google Knowledge Graph and Wikipedia in parallel—falling back to web search only when Wikipedia has no summary—and extracts structured domain hints within a compact 100-word context window.
- **Scores Candidates Locally with Dual Transformer Models:** Runs an embedding router (`all-mpnet-base-v2`) to narrow 114 subcategories down to top relevant candidates, then scores them with a full-precision zero-shot NLI cross-encoder (`mobilebert-uncased-mnli`) using domain-specific hypothesis templates.
- **Escalates Ambiguous Cases to a Rule-Governed AI Supervisor:** Applies a multi-signal confidence gate to decide when local inference is sufficient versus when Gemini should intervene, using Gemini Explicit Context Caching and 62 ontological tie-breaker rules to resolve subtle domain collisions accurately.

---

### Key Features

1. **Two-Tier Exact & Semantic Vector Caching:** Combines a 24-hour Redis exact-match cache (`categorize:<query>`) with a 7-day vector similarity semantic cache (`Xenova/all-mpnet-base-v2` embeddings). Semantic hits are gated by strict primitive agreement and a weighted composite score (cosine similarity, primitive match, and Jaccard word overlap) so homonyms never return false positives.
2. **Cost-Minimized Multi-Source Enrichment:** Fetches Google Knowledge Graph metadata and Wikipedia extracts concurrently (`Promise.allSettled`), triggering paid Serper web search strictly as a fallback when Wikipedia returns empty—while stripping noisy social domains and mapping Knowledge Graph `@type` entries into `[STRUCTURAL DOMAIN]` flags.
3. **12-Primitive, 114-Subcategory Taxonomy Routing:** Classifies inputs into 12 global primitives (*Place, Brand, Media, Assets, Matter, Era, Theory, Persona, Event, Pursuit, Field, Technology*) and 114 granular subcategories (`1A–13I`) with Zod-validated API contracts.
4. **Dual-Model Local AI Funnel (Zero-LLM-Cost Tier):** Warm-loads `Xenova/all-mpnet-base-v2` and full-precision `Xenova/mobilebert-uncased-mnli` in parallel on startup, combining embedding similarity (with exact-keyword boosts and Knowledge Graph primitive injection) and NLI probabilities in a calibrated 50/50 ensemble.
5. **Multi-Signal Heuristic Confidence Gate:** Automatically escalates to Gemini (`Tier 4`) only when needed—triggered by Knowledge Graph structural conflicts, Embedding-vs-NLI primitive disagreement, low confidence (`< 0.85`), tight margins (`delta < 0.25`), short-query ambiguity (`<= 3` words with confidence `< 0.98`), or academic-discipline framing outside `FIELD`.
6. **Gemini Supervisor with Explicit Context Caching & 62 Tie-Breaker Rules:** Pre-caches the complete 114-category taxonomy and 62 deterministic ontological tie-breaker rules in Gemini's context cache (tracked in Redis) to slash input token overhead, executing a strict 3-step algorithm with `thinkingLevel` fallback and automatic cache self-healing.
7. **Anchored Micro-Classification Calibration:** When Gemini overrides the local prediction with a subcategory outside the initial local shortlist, automatically runs a targeted secondary NLI pass across top competitors plus Gemini's selection so all top-5 candidate weights remain calibrated.
8. **Full Observability, Audit Persistence & Containerized Stack:** Returns stage-by-stage latency, token counts, and exact USD cost in every JSON response, persists query logs asynchronously to MongoDB, includes a React/Vite testing interface, and deploys cleanly via Docker Compose.

---

### Tech Stack

- **Backend & API:** Node.js, TypeScript, Express 5, Zod Validation, Mongoose
- **Local AI & NLP Inference:** `@xenova/transformers` (`Xenova/all-mpnet-base-v2`, `Xenova/mobilebert-uncased-mnli` on ONNX Runtime)
- **LLM Supervision & Context Grounding:** Google Gemini API (Explicit Context Caching), Google Knowledge Graph API, Wikipedia API, Serper Search API
- **Caching, Database & DevOps:** Redis 7 (Exact, Semantic Vector & Gemini Cache Tracking), MongoDB 7, Docker & Docker Compose
- **Frontend UI:** React 19, TypeScript, Vite, Tailwind CSS

### Impact

- Accurately disambiguates short, polysemous, and homonym queries (such as brands vs. common dictionary nouns) using live entity context and deterministic tie-breaker rules
- Cuts external LLM and web-search API costs through two-tier caching, Wikipedia-first grounding, local ONNX classification, and Gemini Explicit Context Caching
- Protects against cache outages and API config shifts with graceful Redis degradation, automatic Gemini cache rebuilding, and `thinkingLevel` fallback chains
- Gives product and engineering teams full per-request transparency with latency breakdowns, resolution explanations, candidate weights, and exact token/cost telemetry

### Resume Bullet

Built a hybrid AI query categorization platform using Node.js, TypeScript, `@xenova/transformers`, Redis, MongoDB, and Google Gemini API to classify user queries across a 12-primitive, 114-subcategory taxonomy. Engineered a two-tier exact/semantic vector cache, parallel Google Knowledge Graph and Wikipedia context enrichment, a local `all-mpnet-base-v2` + `mobilebert-uncased-mnli` scoring funnel, a multi-signal heuristic escalation gate, and Gemini Explicit Context Caching backed by 62 ontological tie-breaker rules in a Dockerized full-stack architecture.
