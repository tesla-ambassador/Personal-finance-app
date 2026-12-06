// lib/queries.ts: the SQL the API routes and the worker share. Every query takes a userId
// and filters by it, so one user can never read or change another user's data.
import type { Pool, PoolClient } from "pg";
import { db } from "@/lib/db";

type Queryable = Pool | PoolClient;

export type Overview = { currentCents: number; incomeCents: number; expensesCents: number };

export type ApiTransaction = {
  id: number;
  name: string;
  avatar: string;
  category: string;
  amountCents: number;
  occurredAt: string;
  recurring: boolean;
};

const TRANSACTION_COLUMNS = `id, name, avatar, category, amount_cents AS "amountCents",
  occurred_at AS "occurredAt", recurring`;

/** Current balance = opening balance + every transaction - money set aside in pots. */
export async function getCurrentBalanceCents(userId: number, q: Queryable = db): Promise<number> {
  const { rows } = await q.query(
    `SELECT (SELECT opening_balance_cents FROM account WHERE user_id = $1)
          + (SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE user_id = $1)
          - (SELECT COALESCE(SUM(total_cents), 0) FROM pots WHERE user_id = $1) AS cents`,
    [userId],
  );
  return Number(rows[0].cents ?? 0);
}

export async function getOverview(userId: number): Promise<Overview> {
  const { rows } = await db.query(
    `SELECT COALESCE(SUM(amount_cents) FILTER (WHERE amount_cents > 0), 0) AS income,
            -COALESCE(SUM(amount_cents) FILTER (WHERE amount_cents < 0), 0) AS expenses
     FROM transactions WHERE user_id = $1`,
    [userId],
  );
  return {
    currentCents: await getCurrentBalanceCents(userId),
    incomeCents: Number(rows[0].income),
    expensesCents: Number(rows[0].expenses),
  };
}

export async function listPots(userId: number) {
  const { rows } = await db.query(
    `SELECT id, name, target_cents AS "targetCents", total_cents AS "totalCents", theme
     FROM pots WHERE user_id = $1 ORDER BY id`,
    [userId],
  );
  return rows as { id: number; name: string; targetCents: number; totalCents: number; theme: string }[];
}

/**
 * Budgets with how much was spent in each category, and that category's transactions
 * (newest first) for the "Latest Spending" list on each budget card.
 * spentCents is positive when more went out than came in.
 */
export async function listBudgets(userId: number, q: Queryable = db) {
  const { rows } = await q.query(
    `SELECT b.id, b.category, b.maximum_cents AS "maximumCents", b.theme,
            -COALESCE((SELECT SUM(t.amount_cents) FROM transactions t
                       WHERE t.user_id = b.user_id AND t.category = b.category), 0)::int AS "spentCents",
            COALESCE((SELECT json_agg(t ORDER BY t."occurredAt" DESC)
                      FROM (SELECT ${TRANSACTION_COLUMNS} FROM transactions
                            WHERE user_id = b.user_id AND category = b.category) t), '[]') AS transactions
     FROM budgets b WHERE b.user_id = $1 ORDER BY b.id`,
    [userId],
  );
  return rows as {
    id: number;
    category: string;
    maximumCents: number;
    theme: string;
    spentCents: number;
    transactions: ApiTransaction[];
  }[];
}

export async function listRecurringBills(userId: number) {
  const { rows } = await db.query(
    `SELECT ${TRANSACTION_COLUMNS} FROM transactions
     WHERE user_id = $1 AND recurring ORDER BY occurred_at DESC`,
    [userId],
  );
  return rows as ApiTransaction[];
}

export { TRANSACTION_COLUMNS };
