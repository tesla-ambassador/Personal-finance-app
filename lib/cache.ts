// lib/cache.ts: cache-aside. Read from Redis; on a miss, compute from Postgres and store it.
// Postgres stays the source of truth: the cache is only a copy, and writes delete it.
import { redis } from "@/lib/redis";

export const cacheKeys = {
  overview: (userId: number) => `overview:${userId}`,
};

export async function cached<T>(
  key: string,
  ttlSeconds: number,
  compute: () => Promise<T>,
): Promise<T> {
  try {
    const hit = await redis.get(key);
    if (hit !== null) return JSON.parse(hit) as T;
  } catch {
    // Redis is down: skip the cache rather than fail the request.
  }
  const value = await compute();
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // Same: the value is still correct, it just isn't cached.
  }
  return value;
}

/** Call after any write that changes what a cached value would contain. */
export async function invalidate(...keys: string[]): Promise<void> {
  try {
    await redis.del(...keys);
  } catch {
    // If this fails the entry still expires on its own (see the TTL above).
  }
}
