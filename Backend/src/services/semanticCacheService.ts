import { redisClient } from "../config/redis";
import crypto from "crypto";

export interface SemanticCacheHit {
  distance: number;
  payload: any;
}

interface CacheEntry {
  id: string;
  embedding: number[];
  payload: any;
  timestamp: number;
}

export class SemanticCacheService {
  private readonly PREFIX = "semcache:" + (process.env.CACHE_VERSION || "v1") + ":";
  private readonly SIMILARITY_THRESHOLD = 0.40; // Max cosine distance (>=60% similar)
  private readonly TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

  private localCache: CacheEntry[] = [];
  private isInitialized = false;

  async initIndex(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      // 1. Scan for all semantic cache keys in standard Redis
      let cursor = "0";
      const keys: string[] = [];
      do {
        const res = await redisClient.sendCommand([
          "SCAN", cursor, "MATCH", `${this.PREFIX}*`, "COUNT", "1000"
        ]) as [string, string[]];
        cursor = res[0];
        keys.push(...res[1]);
      } while (cursor !== "0");

      if (keys.length === 0) return;

      // 2. Fetch all keys (batch in chunks of 500 to avoid blocking)
      for (let i = 0; i < keys.length; i += 500) {
        const batchKeys = keys.slice(i, i + 500);
        if (batchKeys.length === 0) continue;
        const values = await redisClient.sendCommand(["MGET", ...batchKeys]) as (string | null)[];
        
        for (let j = 0; j < values.length; j++) {
          const val = values[j];
          if (val) {
            try {
              const entry = JSON.parse(val) as CacheEntry;
              this.localCache.push(entry);
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }
      

    } catch (err: any) {
      console.warn("[SemanticCache] Failed to load from Redis:", err.message);
    }
  }

  async findSimilarTopN(queryEmbedding: number[], limit: number = 5): Promise<SemanticCacheHit[]> {
    await this.initIndex();

    const now = Date.now();
    const validCache: CacheEntry[] = [];
    const hits: SemanticCacheHit[] = [];
    const BROAD_THRESHOLD = 0.70;

    for (const entry of this.localCache) {
      if (now - entry.timestamp > this.TTL_SECONDS * 1000) {
        continue;
      }
      validCache.push(entry);

      const distance = this.cosineDistance(queryEmbedding, entry.embedding);
      if (distance <= BROAD_THRESHOLD) {
        hits.push({ distance, payload: entry.payload });
      }
    }

    this.localCache = validCache;

    hits.sort((a, b) => a.distance - b.distance);
    return hits.slice(0, limit);
  }

  async insert(embedding: number[], payload: any): Promise<void> {
    await this.initIndex();

    try {
      const id = crypto.randomUUID();
      const key = `${this.PREFIX}${id}`;
      
      const entry: CacheEntry = {
        id,
        embedding,
        payload,
        timestamp: Date.now()
      };

      // 1. Add to local memory for instant subsequent reads
      this.localCache.push(entry);

      // 2. Persist to standard Redis with TTL
      await redisClient.set(key, JSON.stringify(entry), {
        EX: this.TTL_SECONDS
      });
      


    } catch (err: any) {
      console.warn("[SemanticCache] insert failed:", err.message);
    }
  }

  private cosineDistance(a: number[], b: number[]): number {
    let dot = 0, magA = 0, magB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      magA += a[i] * a[i];
      magB += b[i] * b[i];
    }
    // Return distance (0 = identical)
    return 1.0 - (dot / (Math.sqrt(magA) * Math.sqrt(magB)));
  }
}
