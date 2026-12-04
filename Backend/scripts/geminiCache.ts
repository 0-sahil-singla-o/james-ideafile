import { connectRedis, redisClient } from "../src/config/redis";
import { cacheManager } from "../src/services/cacheManager";
import { env } from "../src/config/env";
import axios from "axios";

async function main() {
  const action = process.argv[2];

  if (!["status", "create", "delete"].includes(action)) {
    console.log("Usage: ts-node scripts/geminiCache.ts [status|create|delete]");
    process.exit(1);
  }

  await connectRedis();

  try {
    if (action === "create") {
      const name = await cacheManager.createGeminiCache();
      console.log("Cache created manually:", name);
    } 
    else if (action === "delete") {
      await cacheManager.deleteGeminiCache();
      console.log("Cache deleted manually.");
    } 
    else if (action === "status") {
      const cacheName = await cacheManager.getGeminiCache();
      console.log("-----------------------------------------");
      console.log("Gemini Cache Status:");
      console.log("Model:       ", env.geminiModel);
      console.log("Redis Key:   ", env.geminiCacheRedisKey);
      
      if (cacheName) {
        console.log("Cache ID:    ", cacheName);
        console.log("Status:      Exists in Redis");
        
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/${cacheName}?key=${env.geminiApiKey}`;
          const response = await axios.get(url);
          const data = response.data;
          
          console.log("\n--- Gemini API Status ---");
          console.log("Create Time: ", data.createTime);
          console.log("Update Time: ", data.updateTime);
          console.log("Expire Time: ", data.expireTime);
          console.log("Model:       ", data.model);
        } catch (err: any) {
          console.warn("\n[!] Exists in Redis, but failed to fetch from Gemini API.");
          console.warn(err.response?.data || err.message);
        }
      } else {
        console.log("Cache ID:     None");
        console.log("Status:       MISSING (Not found in Redis)");
      }
      console.log("-----------------------------------------");
    }
  } catch (error: any) {
    console.error("Error executing action:", error.response?.data || error.message);
  } finally {
    await redisClient.disconnect();
    process.exit(0);
  }
}

main();
