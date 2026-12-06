import { Budget } from "@/store/budgets-store";

export function sumOfBudgets(budgets: Budget[]): number {
  let totalBudgets = 0;
  budgets.forEach((budget) => (totalBudgets += budget.maximum));
  return totalBudgets;
}

/** Total spent across every budgeted category (each budget's spending comes from the API). */
export function sumOfTransactions(budgets: Budget[]) {
  const total = budgets.reduce((sum, budget) => sum + (budget.spent ?? 0), 0);
  return Math.abs(Math.round(total * 100) / 100);
}
