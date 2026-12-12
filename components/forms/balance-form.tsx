"use client";
// Sets how much money is in your account right now. Used on /setup (right after signup) and
// on /account. The server turns this into an opening balance (see app/api/account/route.ts).
import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api, toCents, toDollars } from "@/lib/api-client";

type AccountResponse = { openingCents: number; currentCents: number };

/** "1,234.5" -> 1234.5, "$-20" -> -20; null if it isn't an amount with at most 2 decimals. */
export function parseDollars(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function BalanceForm({
  submitLabel = "Save Balance",
  onSaved,
}: {
  submitLabel?: string;
  onSaved?: (account: AccountResponse) => void;
}) {
  const [value, setValue] = React.useState("");
  const [loaded, setLoaded] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  // Start from the balance the server has, so editing shows the real current figure.
  React.useEffect(() => {
    api<AccountResponse>("/api/account")
      .then((account) => {
        setValue(account.currentCents === 0 ? "" : toDollars(account.currentCents).toFixed(2));
        setLoaded(true);
      })
      .catch((err) => setError((err as Error).message));
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dollars = parseDollars(value);
    if (dollars === null) {
      setError("Enter an amount like 2500 or 2500.50.");
      return;
    }
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const account = await api<AccountResponse>("/api/account", {
        method: "PUT",
        body: { currentBalanceCents: toCents(dollars) },
      });
      setValue(toDollars(account.currentCents).toFixed(2));
      setSaved(true);
      onSaved?.(account);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1">
        <Label htmlFor="balance" className="block text-[0.75rem] font-bold text-[#696868]">
          Current Balance
        </Label>
        <div className="relative">
          <span className="absolute left-5 top-0 h-full flex items-center text-[#B3B3B3]">$</span>
          <Input
            id="balance"
            name="balance"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 2500.00"
            value={value}
            disabled={!loaded}
            onChange={(e) => {
              setValue(e.target.value);
              setSaved(false);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby="balance-help"
            className="border-[#98908B] px-5 pl-8 py-3 placeholder:text-[#B3B3B3]"
          />
        </div>
        <p id="balance-help" className="text-[0.75rem] text-[#696868]">
          What your bank shows right now, not counting money already in pots.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-[0.875rem] text-[#C94736]">
          {error}
        </p>
      )}
      {saved && !error && (
        <p role="status" className="text-[0.875rem] text-[#277C78]">
          Balance saved.
        </p>
      )}

      <Button
        type="submit"
        disabled={pending || !loaded}
        className="w-full p-4 bg-[#201F24] text-white font-bold text-[0.875rem]"
      >
        {pending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
