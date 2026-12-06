// GET  /api/budgets -> { budgets: [{ id, category, maximumCents, theme, spentCents, transactions }] }
// POST /api/budgets { category, maximumCents, theme } -> 201 { budget }   (409 if category/theme taken)
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonBody, route } from "@/lib/http";
import { enqueue } from "@/lib/queue";
import { rateLimit } from "@/lib/rate-limit";
import { listBudgets } from "@/lib/queries";
import { budgetSchema } from "@/lib/validation";

export const GET = route(async () => {
  const user = await requireUser();
  return Response.json({ budgets: await listBudgets(user.id) });
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const { category, maximumCents, theme } = budgetSchema.parse(await jsonBody(request));

  const { rows } = await db.query(
    `INSERT INTO budgets (user_id, category, maximum_cents, theme) VALUES ($1, $2, $3, $4)
     RETURNING id, category, maximum_cents AS "maximumCents", theme`,
    [user.id, category, maximumCents, theme],
  );
  // The new limit may already be exceeded. Checking is the worker's job, not this request's.
  await enqueue("check-budgets", { userId: user.id });
  return Response.json({ budget: rows[0] }, { status: 201 });
});
