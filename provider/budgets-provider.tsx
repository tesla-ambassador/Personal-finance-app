"use client";
import React from "react";
import { type BudgetStore, createBudgetStore } from "@/store/budgets-store";
import { useStore } from "zustand";

export type BudgetStoreAPI = ReturnType<typeof createBudgetStore>;

export const BudgetStoreContext = React.createContext<
  BudgetStoreAPI | undefined
>(undefined);

interface BudgetStoreProviderProps {
  children: React.ReactNode;
}

export const BudgetStoreProvider = ({ children }: BudgetStoreProviderProps) => {
  const [store] = React.useState(() => createBudgetStore());

  // Fetch this page's data from the API once, when the page mounts.
  React.useEffect(() => {
    store.getState().load();
  }, [store]);

  return (
    <BudgetStoreContext.Provider value={store}>
      {children}
    </BudgetStoreContext.Provider>
  );
};

export const useBudgetStore = <T,>(selector: (store: BudgetStore) => T): T => {
  const budgetStoreContext = React.useContext(BudgetStoreContext);

  if (!budgetStoreContext) {
    throw new Error(
      `useBudgetStore can only be used within the BudgetStoreProvider`
    );
  }

  return useStore(budgetStoreContext, selector);
};
