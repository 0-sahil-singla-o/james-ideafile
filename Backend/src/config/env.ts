import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  serperApiKey: process.env.SERPER_API_KEY ?? "",

  // Optional Gemini validation layer. With no key the pipeline runs exactly as
  // before; the validation step is simply skipped.
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.1-flash",
  googleKgApiKey: process.env.GOOGLE_KG_API_KEY ?? "",

  embeddingModel: process.env.EMBEDDING_MODEL || "Xenova/all-mpnet-base-v2",
  nliModel: process.env.NLI_MODEL || "Xenova/mobilebert-uncased-mnli",

  geminiCacheEnabled: process.env.GEMINI_CACHE_ENABLED === "true",
  geminiCacheTtl: parseInt(process.env.GEMINI_CACHE_TTL || "3600", 10),
  geminiCacheRedisKey: process.env.GEMINI_CACHE_REDIS_KEY || "gemini:context-cache:3.5-flash-lite",
  geminiThinkingLevel: process.env.GEMINI_THINKING_LEVEL || "minimal",
};
