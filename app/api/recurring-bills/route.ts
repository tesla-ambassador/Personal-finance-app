// GET /api/recurring-bills -> { today, bills: [{ ...transaction, status }], summary }
// Each bill's status (paid / dueSoon / upcoming) is worked out here, in one place,
// so the bills page, the overview and the worker all agree.
import { requireUser } from "@/lib/auth";
import { appToday, billStatus, summarizeBills } from "@/lib/bills";
import { route } from "@/lib/http";
import { listRecurringBills } from "@/lib/queries";

export const GET = route(async () => {
  const user = await requireUser();
  const today = appToday();
  const bills = (await listRecurringBills(user.id)).map((bill) => ({
    ...bill,
    status: billStatus(new Date(bill.occurredAt), today),
  }));
  return Response.json({ today: today.toISOString(), bills, summary: summarizeBills(bills) });
});
