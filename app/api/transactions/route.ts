// GET  /api/transactions?search=&category=&sort=date.desc&page=1&pageSize=10
//   -> { transactions: [...], total, page, pageSize }
// POST /api/transactions { name, category, amountCents, occurredOn, recurring } -> 201 { transaction }
// Searching, filtering, sorting and paging all happen in SQL, so the browser only ever
// receives the rows it shows.
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cacheKeys, invalidate } from "@/lib/cache";
import { jsonBody, route } from "@/lib/http";
import { enqueue } from "@/lib/queue";
import { rateLimit } from "@/lib/rate-limit";
import { TRANSACTION_COLUMNS } from "@/lib/queries";
import {
  newTransactionSchema,
  TRANSACTION_SORTS,
  transactionsQuerySchema,
} from "@/lib/validation";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const query = transactionsQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

  // Build the WHERE clause one condition at a time. Values always go through placeholders.
  const values: unknown[] = [user.id];
  const where = ["user_id = $1"];
  if (query.search) {
    values.push(`%${query.search}%`);
    where.push(`name ILIKE $${values.length}`); // ILIKE = case-insensitive LIKE
  }
  if (query.category && query.category !== "All Transactions") {
    values.push(query.category);
    where.push(`category = $${values.length}`);
  }
  const whereSql = where.join(" AND ");

  // Column names can't be placeholders, so the ORDER BY comes from a fixed list
  // (TRANSACTION_SORTS). Anything else in ?sort= was already replaced with the default.
  // "id DESC" breaks ties so rows don't swap between pages when two dates are equal.
  const orderSql = `${TRANSACTION_SORTS[query.sort]}, id DESC`;
  const offset = (query.page - 1) * query.pageSize;

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT ${TRANSACTION_COLUMNS} FROM transactions WHERE ${whereSql}
       ORDER BY ${orderSql} LIMIT ${query.pageSize} OFFSET ${offset}`,
      values,
    ),
    db.query(`SELECT count(*)::int AS total FROM transactions WHERE ${whereSql}`, values),
  ]);

  return Response.json({
    transactions: rows.rows,
    total: count.rows[0].total,
    page: query.page,
    pageSize: query.pageSize,
  });
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const t = newTransactionSchema.parse(await jsonBody(request));

  // The form only picks a day. Noon UTC keeps it on that same day in every time zone the
  // UI is likely to show it in (midnight UTC would show as the day before in the Americas).
  // Transactions added here have no picture: the UI shows the name's initials instead.
  const { rows } = await db.query(
    `INSERT INTO transactions (user_id, name, avatar, category, amount_cents, occurred_at, recurring)
     VALUES ($1, $2, '', $3, $4, ($5::date + interval '12 hours') AT TIME ZONE 'UTC', $6)
     RETURNING ${TRANSACTION_COLUMNS}`,
    [user.id, t.name, t.category, t.amountCents, t.occurredOn, t.recurring],
  );

  // The overview totals just changed, and new spending might push a budget over its limit.
  await invalidate(cacheKeys.overview(user.id));
  if (t.amountCents < 0) await enqueue("check-budgets", { userId: user.id });

  return Response.json({ transaction: rows[0] }, { status: 201 });
});
