// lib/redis.ts: one shared Redis connection for the API (cache + rate limiting).
// Same globalThis trick as lib/db.ts, so dev reloads don't open new connections.
import IORedis from "ioredis";

const globalForRedis = globalThis as unknown as { redis?: IORedis };

export const redis =
  globalForRedis.redis ??
  new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    // Fail a command after one retry instead of making the request hang while Redis is down.
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });

// Without a listener, ioredis would print an unhandled error for every failed reconnect.
redis.on("error", (err) => console.warn("[redis]", err.message));

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
