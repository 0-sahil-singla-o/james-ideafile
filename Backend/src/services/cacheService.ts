import { redisClient } from "../config/redis";

export class CacheService {
  // The cache is best-effort: a Redis hiccup (transient disconnect on a managed
  // instance, eviction, etc.) must NOT sink the classification request. On any
  // failure we degrade to "no cache" and let the pipeline run normally.
  async get(key: string) {
    try {
      const value = await redisClient.get(key);

      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.warn(`[cacheService] get failed, bypassing cache: ${error}`);
      return null;
    }
  }

  async set(key: string, value: unknown, ttl = 60 * 60 * 24) {
    try {
      await redisClient.set(key, JSON.stringify(value), {
        EX: ttl,
      });
    } catch (error) {
      console.warn(`[cacheService] set failed, continuing: ${error}`);
    }
  }
}
