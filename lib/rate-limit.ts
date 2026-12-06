// lib/rate-limit.ts: fixed-window rate limiting with one Redis counter per client per window.
import { redis } from "@/lib/redis";
import { HttpError } from "@/lib/http";

/**
 * Allows `limit` requests per `windowSeconds` for `key`, then throws a 429.
 * INCR creates the counter at 1 on the first request; EXPIRE deletes it when the window ends,
 * which resets the count. Both run in one MULTI so they can't be split by another request.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  let count: number;
  try {
    const result = await redis.multi().incr(key).expire(key, windowSeconds, "NX").exec();
    count = Number(result?.[0]?.[1] ?? 0);
  } catch {
    return; // Redis is down: let the request through rather than block everyone.
  }
  if (count > limit) {
    throw new HttpError(429, "Too many requests. Please wait a minute and try again.");
  }
}

/** Best-effort client IP (Vercel and most proxies set x-forwarded-for). */
export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
