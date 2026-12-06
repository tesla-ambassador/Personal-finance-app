// lib/jobs.ts: what each background job does. worker/index.ts runs these when BullMQ hands it a job.
// Both jobs are idempotent: running one twice has the same effect as running it once, because
// BullMQ retries failed jobs and a job can be interrupted halfway.
import { db, withTransaction } from "@/lib/db";
import { appToday, monthKey } from "@/lib/bills";
import { cacheKeys, invalidate } from "@/lib/cache";
import { enqueue } from "@/lib/queue";
import { listBudgets } from "@/lib/queries";

/**
 * Pays every recurring bill whose day of the month has arrived and that hasn't been paid
 * this month yet, by adding the payment as a transaction. Runs daily (see worker/index.ts).
 */
export async function runRecurringBills(today = appToday()) {
  const month = monthKey(today);
  // Each bill's most recent payment tells us its amount and the day of the month it's due.
  const { rows: bills } = await db.query(
    `SELECT DISTINCT ON (user_id, name) user_id, name, avatar, category, amount_cents,
            EXTRACT(DAY FROM occurred_at AT TIME ZONE 'UTC')::int AS due_day
     FROM transactions WHERE recurring
     ORDER BY user_id, name, occurred_at DESC`,
  );

  let paid = 0;
  const usersPaid = new Set<number>();
  for (const bill of bills) {
    if (bill.due_day > today.getUTCDate()) continue; // not due yet this month

    const didPay = await withTransaction(async (client) => {
      // Claim this bill for this month. If the row already exists (an earlier run, or a retry),
      // ON CONFLICT skips it and RETURNING gives nothing back, so we stop here.
      const claim = await client.query(
        `INSERT INTO recurring_bill_runs (user_id, bill_name, month) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING RETURNING 1`,
        [bill.user_id, bill.name, month],
      );
      if (!claim.rowCount) return false;

      // Paid by hand already this month (e.g. imported data)? Then record the claim only.
      const existing = await client.query(
        `SELECT 1 FROM transactions WHERE user_id = $1 AND name = $2 AND recurring
           AND occurred_at >= $3::date AND occurred_at < $3::date + interval '1 month'`,
        [bill.user_id, bill.name, month],
      );
      if (existing.rowCount) return false;

      await client.query(
        `INSERT INTO transactions (user_id, name, avatar, category, amount_cents, occurred_at, recurring)
         VALUES ($1, $2, $3, $4, $5, $6::date + ($7 - 1) * interval '1 day', TRUE)`,
        [bill.user_id, bill.name, bill.avatar, bill.category, bill.amount_cents, month, bill.due_day],
      );
      return true;
    });

    if (didPay) {
      paid += 1;
      usersPaid.add(bill.user_id);
    }
  }

  // New spending: refresh the cached overview and check budgets for everyone affected.
  for (const userId of usersPaid) {
    await invalidate(cacheKeys.overview(userId));
    await enqueue("check-budgets", { userId });
  }
  return { checked: bills.length, paid };
}

/** Records an alert for each budget whose spending is over its limit (once per limit). */
export async function runCheckBudgets(userId: number) {
  const budgets = await listBudgets(userId);
  let alerts = 0;
  for (const budget of budgets) {
    if (budget.spentCents <= budget.maximumCents) continue;
    const { rowCount } = await db.query(
      `INSERT INTO budget_alerts (user_id, budget_id, spent_cents, maximum_cents)
       VALUES ($1, $2, $3, $4) ON CONFLICT (budget_id, maximum_cents) DO NOTHING`,
      [userId, budget.id, budget.spentCents, budget.maximumCents],
    );
    alerts += rowCount ?? 0;
  }
  return { budgets: budgets.length, newAlerts: alerts };
}
