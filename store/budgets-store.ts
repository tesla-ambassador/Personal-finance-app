// store/budgets-store.ts: budgets (with spending), the latest transactions and recurring bills,
// loaded from the API. Like the pots store, every change is followed by a reload.
import { createStore } from "zustand";
import { Transaction } from "@/@types/data-types";
import { api, toCents, toDollars, toTransaction, type RecurringBill } from "@/lib/api-client";
import type { ApiTransaction } from "@/lib/queries";
import type { BillStatus, BillSummary } from "@/lib/bills";
import { toast } from "@/hooks/use-toast";

export type Budget = {
  id?: number;
  category: string;
  maximum: number;
  theme: string;
  /** Dollars spent in this category (positive = more went out than came in). */
  spent?: number;
  /** This category's transactions, newest first. */
  transactions?: Transaction[];
};

type ApiBudget = {
  id: number;
  category: string;
  maximumCents: number;
  theme: string;
  spentCents: number;
  transactions: ApiTransaction[];
};

export type BillTotals = Record<BillStatus, { count: number; total: number }>;

export type BudgetState = {
  budgets: Budget[];
  latestTransactions: Transaction[];
  recurringBills: RecurringBill[];
  billSummary: BillTotals;
  loaded: boolean;
};

export type BudgetActions = {
  load: () => Promise<void>;
  createBudget: (newBudget: Budget) => Promise<void>;
  deleteBudget: (themeId: string) => Promise<void>;
  editBudget: (themeId: string, updatedBudget: Budget) => Promise<void>;
};

export type BudgetStore = BudgetState & BudgetActions;

const emptyTotals = { count: 0, total: 0 };
const emptyState: BudgetState = {
  budgets: [],
  latestTransactions: [],
  recurringBills: [],
  billSummary: { paid: emptyTotals, dueSoon: emptyTotals, upcoming: emptyTotals },
  loaded: false,
};

function showError(error: unknown) {
  toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
}

export const createBudgetStore = (initState: BudgetState = emptyState) => {
  return createStore<BudgetStore>()((set, get) => {
    const idFor = (themeId: string) => get().budgets.find((b) => b.theme === themeId)?.id;

    const mutate = async (change: () => Promise<unknown>) => {
      try {
        await change();
      } catch (error) {
        showError(error);
      }
      await get().load();
    };

    const toBody = (budget: Budget) => ({
      category: budget.category,
      maximumCents: toCents(budget.maximum),
      theme: budget.theme,
    });

    return {
      ...initState,
      load: async () => {
        try {
          const [{ budgets }, latest, bills] = await Promise.all([
            api<{ budgets: ApiBudget[] }>("/api/budgets"),
            api<{ transactions: ApiTransaction[] }>("/api/transactions?pageSize=5"),
            api<{
              bills: (ApiTransaction & { status: BillStatus })[];
              summary: BillSummary;
            }>("/api/recurring-bills"),
          ]);
          const totals = (status: BillStatus) => ({
            count: bills.summary[status].count,
            total: toDollars(bills.summary[status].totalCents),
          });
          set({
            budgets: budgets.map((b) => ({
              id: b.id,
              category: b.category,
              maximum: toDollars(b.maximumCents),
              theme: b.theme,
              spent: toDollars(b.spentCents),
              transactions: b.transactions.map(toTransaction),
            })),
            latestTransactions: latest.transactions.map(toTransaction),
            recurringBills: bills.bills.map((b) => ({ ...toTransaction(b), status: b.status })),
            billSummary: {
              paid: totals("paid"),
              dueSoon: totals("dueSoon"),
              upcoming: totals("upcoming"),
            },
            loaded: true,
          });
        } catch (error) {
          showError(error);
        }
      },
      createBudget: (budget) =>
        mutate(() => api("/api/budgets", { method: "POST", body: toBody(budget) })),
      editBudget: (themeId, budget) =>
        mutate(() =>
          api(`/api/budgets/${idFor(themeId)}`, { method: "PATCH", body: toBody(budget) }),
        ),
      deleteBudget: (themeId) =>
        mutate(() => api(`/api/budgets/${idFor(themeId)}`, { method: "DELETE" })),
    };
  });
};

// The UI labels each bill group; the API names them by status.
const STATUS_FOR_LABEL: Record<string, BillStatus> = {
  "Paid Bills": "paid",
  "Total Upcoming": "upcoming",
  "Due Soon": "dueSoon",
};

/** The count and total for one of the labelled groups on the bills summary cards. */
export function billTotalsFor(summary: BillTotals, label: string) {
  return summary[STATUS_FOR_LABEL[label] ?? "upcoming"];
}
