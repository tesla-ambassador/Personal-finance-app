// PATCH  /api/pots/:id { name, targetCents, theme } -> { pot }
// DELETE /api/pots/:id -> 204. The pot's money goes back to the current balance automatically,
// because the balance is calculated as opening + transactions - pots.
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cacheKeys, invalidate } from "@/lib/cache";
import { HttpError, idParam, jsonBody, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { potSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export const PATCH = route(async (request: Request, context: Context) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const id = await idParam(context);
  const { name, targetCents, theme } = potSchema.parse(await jsonBody(request));

  // "AND user_id = $5" means another user's pot id simply matches nothing: a 404, not a leak.
  const { rows } = await db.query(
    `UPDATE pots SET name = $1, target_cents = $2, theme = $3
     WHERE id = $4 AND user_id = $5
     RETURNING id, name, target_cents AS "targetCents", total_cents AS "totalCents", theme`,
    [name, targetCents, theme, id, user.id],
  );
  if (!rows[0]) throw new HttpError(404, "Pot not found.");
  return Response.json({ pot: rows[0] });
});

export const DELETE = route(async (_request: Request, context: Context) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const id = await idParam(context);

  const { rowCount } = await db.query("DELETE FROM pots WHERE id = $1 AND user_id = $2", [
    id,
    user.id,
  ]);
  if (!rowCount) throw new HttpError(404, "Pot not found.");
  await invalidate(cacheKeys.overview(user.id)); // the current balance just went up
  return new Response(null, { status: 204 });
});
