// GET /api/transactions?search=&category=&sort=date.desc&page=1&pageSize=10
//   -> { transactions: [...], total, page, pageSize }
// Searching, filtering, sorting and paging all happen in SQL, so the browser only ever
// receives the rows it shows.
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";
import { TRANSACTION_COLUMNS } from "@/lib/queries";
import { TRANSACTION_SORTS, transactionsQuerySchema } from "@/lib/validation";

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
