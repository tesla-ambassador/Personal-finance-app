// GET /api/alerts -> { alerts: [...] }  Budget alerts written by the worker's check-budgets job.
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async () => {
  const user = await requireUser();
  const { rows } = await db.query(
    `SELECT a.id, b.category, a.spent_cents AS "spentCents", a.maximum_cents AS "maximumCents",
            a.created_at AS "createdAt"
     FROM budget_alerts a JOIN budgets b ON b.id = a.budget_id
     WHERE a.user_id = $1 ORDER BY a.created_at DESC`,
    [user.id],
  );
  return Response.json({ alerts: rows });
});
