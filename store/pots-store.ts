// store/pots-store.ts: pots and the balance, loaded from the API.
// The server is the source of truth: after every change we reload from it rather than
// editing the local copy by hand, so the screen always shows what's really saved.
import { createStore } from "zustand";
import { Balance } from "@/@types/data-types";
import { api, toCents, toDollars } from "@/lib/api-client";
import type { Overview } from "@/lib/queries";
import { toast } from "@/hooks/use-toast";

export type Pot = {
  id?: number;
  name: string;
  target: number;
  total: number;
  theme: string;
};

type ApiPot = { id: number; name: string; targetCents: number; totalCents: number; theme: string };

export type PotsState = {
  pots: Pot[];
  balance: Balance;
  loaded: boolean;
};

export type PotsActions = {
  load: () => Promise<void>;
  addPot: (newPot: Pot) => Promise<void>;
  editPot: (themeId: string, updatedPot: Pot) => Promise<void>;
  deletePot: (themeId: string) => Promise<void>;
  /** Moves money so the pot's total becomes `newTotal` (a deposit or a withdrawal). */
  updateTotal: (newTotal: number, themeId: string) => Promise<void>;
};

export type PotsStore = PotsState & PotsActions;

const emptyState: PotsState = {
  pots: [],
  balance: { current: 0, income: 0, expenses: 0 },
  loaded: false,
};

function showError(error: unknown) {
  toast({
    title: "Error",
    description: (error as Error).message,
    variant: "destructive",
  });
}

export const createPotsStore = (initState: PotsState = emptyState) => {
  return createStore<PotsStore>()((set, get) => {
    // Pots are identified by theme in the UI (themes are unique per user).
    const idFor = (themeId: string) => get().pots.find((pot) => pot.theme === themeId);

    // Run a change, then reload; show the API's message if it fails.
    const mutate = async (change: () => Promise<unknown>) => {
      try {
        await change();
      } catch (error) {
        showError(error);
      }
      await get().load();
    };

    return {
      ...initState,
      load: async () => {
        try {
          const [{ pots }, overview] = await Promise.all([
            api<{ pots: ApiPot[] }>("/api/pots"),
            api<Overview>("/api/overview"),
          ]);
          set({
            pots: pots.map((p) => ({
              id: p.id,
              name: p.name,
              target: toDollars(p.targetCents),
              total: toDollars(p.totalCents),
              theme: p.theme,
            })),
            balance: {
              current: toDollars(overview.currentCents),
              income: toDollars(overview.incomeCents),
              expenses: toDollars(overview.expensesCents),
            },
            loaded: true,
          });
        } catch (error) {
          showError(error);
        }
      },
      addPot: (pot) =>
        mutate(() =>
          api("/api/pots", {
            method: "POST",
            body: { name: pot.name, targetCents: toCents(pot.target), theme: pot.theme },
          }),
        ),
      editPot: (themeId, pot) =>
        mutate(() =>
          api(`/api/pots/${idFor(themeId)?.id}`, {
            method: "PATCH",
            body: { name: pot.name, targetCents: toCents(pot.target), theme: pot.theme },
          }),
        ),
      deletePot: (themeId) =>
        mutate(() => api(`/api/pots/${idFor(themeId)?.id}`, { method: "DELETE" })),
      updateTotal: (newTotal, themeId) =>
        mutate(async () => {
          const pot = idFor(themeId);
          if (!pot) return;
          const changeCents = toCents(newTotal) - toCents(pot.total);
          if (changeCents === 0) return;
          await api(`/api/pots/${pot.id}/${changeCents > 0 ? "deposit" : "withdraw"}`, {
            method: "POST",
            body: { amountCents: Math.abs(changeCents) },
          });
        }),
    };
  });
};
