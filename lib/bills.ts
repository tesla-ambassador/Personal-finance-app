// lib/bills.ts: the rules for recurring bills, shared by the API and the worker.
// Pure functions (no database), so they're easy to unit test.

export type BillStatus = "paid" | "dueSoon" | "upcoming";

/**
 * The date the app treats as "today". The sample data stops in August 2024, so by default
 * the app is frozen on 19 Aug 2024 (the date the original UI hard-coded). Set APP_TODAY=now
 * to use the real date, or APP_TODAY=YYYY-MM-DD for any other day.
 */
export function appToday(): Date {
  const setting = process.env.APP_TODAY ?? "2024-08-19";
  if (setting === "now") return new Date();
  const date = new Date(`${setting}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid APP_TODAY: ${setting}`);
  return date;
}

/**
 * Bills repeat monthly on the same day of the month:
 * - day already passed this month           -> paid
 * - due today or within the next 5 days      -> dueSoon
 * - later this month                         -> upcoming
 */
export function billStatus(billDate: Date, today: Date): BillStatus {
  const daysUntilDue = billDate.getUTCDate() - today.getUTCDate();
  if (daysUntilDue >= 0 && daysUntilDue <= 5) return "dueSoon";
  if (daysUntilDue < 0) return "paid";
  return "upcoming";
}

export type BillSummary = Record<BillStatus, { count: number; totalCents: number }>;

export function summarizeBills(
  bills: { amountCents: number; status: BillStatus }[],
): BillSummary {
  const summary: BillSummary = {
    paid: { count: 0, totalCents: 0 },
    dueSoon: { count: 0, totalCents: 0 },
    upcoming: { count: 0, totalCents: 0 },
  };
  for (const bill of bills) {
    summary[bill.status].count += 1;
    summary[bill.status].totalCents += Math.abs(bill.amountCents);
  }
  return summary;
}

/** First day of the month (UTC), as YYYY-MM-DD: the key the recurring job uses per month. */
export function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}
