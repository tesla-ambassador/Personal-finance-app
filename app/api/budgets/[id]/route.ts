// PATCH  /api/budgets/:id { category, maximumCents, theme } -> { budget }
// DELETE /api/budgets/:id -> 204
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, idParam, jsonBody, route } from "@/lib/http";
import { enqueue } from "@/lib/queue";
import { rateLimit } from "@/lib/rate-limit";
import { budgetSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export const PATCH = route(async (request: Request, context: Context) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const id = await idParam(context);
  const { category, maximumCents, theme } = budgetSchema.parse(await jsonBody(request));

  const { rows } = await db.query(
    `UPDATE budgets SET category = $1, maximum_cents = $2, theme = $3
     WHERE id = $4 AND user_id = $5
     RETURNING id, category, maximum_cents AS "maximumCents", theme`,
    [category, maximumCents, theme, id, user.id],
  );
  if (!rows[0]) throw new HttpError(404, "Budget not found.");
  await enqueue("check-budgets", { userId: user.id });
  return Response.json({ budget: rows[0] });
});

export const DELETE = route(async (_request: Request, context: Context) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const id = await idParam(context);

  const { rowCount } = await db.query("DELETE FROM budgets WHERE id = $1 AND user_id = $2", [
    id,
    user.id,
  ]);
  if (!rowCount) throw new HttpError(404, "Budget not found.");
  return new Response(null, { status: 204 });
});
