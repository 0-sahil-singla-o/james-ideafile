# ThoughtForm Architecture Overview

This document provides a high-level overview of the ThoughtForm project architecture based on the current codebase.

## 1. High-Level System Architecture
ThoughtForm is a full-stack application that classifies user queries into specific protocols using local NLP models (Zero-Shot Classification) augmented by web scraping (for context) and validated by Gemini. 

The system relies on a **React frontend** and an **Express.js backend** powered by Node.js. It integrates **MongoDB** for persistent storage and **Redis** for caching.

## 2. Frontend (`frontend/` directory)
- **Framework**: React 19 + Vite + TypeScript.
- **Styling**: Tailwind CSS (`@tailwindcss/vite`).
- **Icons & UI**: `lucide-react` for icons, `react-hot-toast` for notifications.
- **Core Workflow**: 
  - The main interface (`Home.tsx`) presents a search form.
  - Users enter a query and can toggle "Enable Web Context (Serper API)" to scrape the web for obscure queries.
  - Results (including confidence scores and validation status) are displayed via a `ResultCard` component.

## 3. Backend (`Backend/` directory)
- **Framework**: Express.js with TypeScript (`server.ts` & `app.ts`).
- **Database**: Mongoose / MongoDB (`ThreadTopic` schema in `models/categorizerModel.ts`) stores the queries, their assigned protocols, confidence scores, and Gemini validation outcomes.
- **Caching & Performance**: Redis is used for standard caching (`cacheService.ts`) and potentially semantic caching (`semanticCacheService.ts`).
- **NLP & AI Models**:
  - Leverages `@xenova/transformers` for local inference.
  - Loads a Zero-Shot Classifier and an Embedding model directly on the server at startup.
  - Optionally uses Gemini (`geminiValidationService.ts`) to validate or correct the classification.

## 4. Key Backend Services (`Backend/src/services/`)
- **`categorizerService.ts`**: The main orchestrator that handles the classification flow.
- **`classificationService.ts` / `embeddingService.ts`**: Wrappers for the local NLP transformer models.
- **`contextService.ts` / `searchService.ts` / `crawlService.ts`**: Services used to fetch web context (via Serper API and crawling) to augment the classification of complex queries.
- **`geminiValidationService.ts`**: An optional LLM step to double-check the local model's output.
- **`cacheService.ts` / `semanticCacheService.ts`**: Handles caching, preventing duplicate heavy inferences for similar queries.
