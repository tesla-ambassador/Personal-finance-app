// GET  /api/pots                          -> { pots: [...] }
// POST /api/pots { name, targetCents, theme } -> 201 { pot }   (409 if the theme is taken)
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonBody, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { listPots } from "@/lib/queries";
import { potSchema } from "@/lib/validation";

export const GET = route(async () => {
  const user = await requireUser();
  return Response.json({ pots: await listPots(user.id) });
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const { name, targetCents, theme } = potSchema.parse(await jsonBody(request));

  const { rows } = await db.query(
    `INSERT INTO pots (user_id, name, target_cents, theme) VALUES ($1, $2, $3, $4)
     RETURNING id, name, target_cents AS "targetCents", total_cents AS "totalCents", theme`,
    [user.id, name, targetCents, theme],
  );
  return Response.json({ pot: rows[0] }, { status: 201 });
});
