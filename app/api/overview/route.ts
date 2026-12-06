// GET /api/overview -> { currentCents, incomeCents, expensesCents }
// Cached in Redis for 60 seconds per user; any write that changes these numbers deletes the cache.
import { requireUser } from "@/lib/auth";
import { cached, cacheKeys } from "@/lib/cache";
import { route } from "@/lib/http";
import { getOverview } from "@/lib/queries";

export const GET = route(async () => {
  const user = await requireUser();
  const overview = await cached(cacheKeys.overview(user.id), 60, () => getOverview(user.id));
  return Response.json(overview);
});
