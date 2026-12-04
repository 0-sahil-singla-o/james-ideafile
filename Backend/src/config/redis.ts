import { createClient } from "redis";

export const redisClient = createClient({
  url: process.env.REDIS_URL,
});

// node-redis emits 'error' on every transient disconnect/reconnect. Without a
// listener an unhandled 'error' event can take down the whole process. The
// client auto-reconnects, so we log and let it recover (cacheService degrades
// gracefully in the meantime).
redisClient.on("error", (error) => {
  console.error("[redis] client error:", error);
});

export const connectRedis = async (): Promise<void> => {
  try {
    await redisClient.connect();

    console.log("Redis Connected");
  } catch (error) {
    console.error("Redis Connection Failed", error);

    process.exit(1);
  }
};
