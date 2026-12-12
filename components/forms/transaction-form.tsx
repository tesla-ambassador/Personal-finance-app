"use client";
// The "Add Transaction" form on the Transactions page. Posts to /api/transactions.
// The form checks the fields so you get messages straight away; the server checks them again
// (lib/validation.ts) because anyone can call the API without this form.
import React from "react";
import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormHeading } from "@/components/forms/general-form";
import { budgetCategories } from "@/lib/constants";
import { api, toCents } from "@/lib/api-client";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/** Today in the browser's own time zone, as YYYY-MM-DD (what <input type="date"> uses). */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const formSchema = z
  .object({
    direction: z.enum(["out", "in"]),
    name: z
      .string()
      .trim()
      .min(1, { error: "Enter who it was paid to or received from." })
      .max(40, { error: "Keep it under 40 characters." }),
    category: z.string().min(1, { error: "Choose a category." }),
    amount: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,2})?$/, { error: "Enter an amount like 25 or 25.50." })
      .refine((value) => Number(value) > 0, { error: "Amount must be more than 0." }),
    date: z.string().min(1, { error: "Choose a date." }),
    recurring: z.boolean(),
  })
  .refine((values) => values.date <= localToday(), {
    path: ["date"],
    error: "Date can't be in the future.",
  });

type FormValues = z.infer<typeof formSchema>;

export function TransactionForm({ onAdded }: { onAdded?: () => void }) {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      direction: "out",
      name: "",
      category: "",
      amount: "",
      date: localToday(),
      recurring: false,
    },
  });
  const direction = useWatch({ control: form.control, name: "direction" });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    const cents = toCents(Number(values.amount));
    try {
      await api("/api/transactions", {
        method: "POST",
        body: {
          name: values.name,
          category: values.category,
          // The API stores money out as a negative amount and money in as a positive one.
          amountCents: values.direction === "out" ? -cents : cents,
          occurredOn: values.date,
          recurring: values.direction === "out" && values.recurring,
        },
      });
    } catch (error) {
      setServerError((error as Error).message);
      return;
    }
    toast({ title: "Transaction added", description: values.name });
    onAdded?.();
    closeRef.current?.click();
  }

  return (
    <div className="space-y-4">
      <FormHeading
        title="Add Transaction"
        desc="Record money you spent or received. Your balance, budgets and bills update to match."
      />
      <Form {...form}>
        <form className="space-y-4" onSubmit={(e) => form.handleSubmit(onSubmit)(e)} noValidate>
          <DialogClose ref={closeRef} className="hidden" />

          <FormField
            control={form.control}
            name="direction"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#696868] font-semibold">Type</FormLabel>
                <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["out", "Money Out"],
                      ["in", "Money In"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === value}
                      onClick={() => field.onChange(value)}
                      className={cn(
                        "rounded-lg border px-4 py-3 text-[0.875rem] font-bold transition-colors",
                        field.value === value
                          ? "bg-[#201F24] border-[#201F24] text-white"
                          : "border-[#98908B] text-[#201F24] hover:bg-[#F8F4F0]",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#696868] font-semibold">
                  {direction === "out" ? "Paid To" : "Received From"}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    autoComplete="off"
                    placeholder={direction === "out" ? "e.g. Green Grocers" : "e.g. Employer Ltd"}
                    className="px-5 py-3 placeholder:text-[#B3B3B3]"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[#696868] font-semibold">Category</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="px-5 py-3">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectGroup>
                      {budgetCategories.map((category) => (
                        <SelectItem key={category} value={category} className="text-[0.875rem]">
                          {category}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#696868] font-semibold">Amount</FormLabel>
                  {/* FormControl goes on the input itself so the label points at it */}
                  <div className="relative flex">
                    <FormControl>
                      <Input
                        {...field}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="e.g. 25.50"
                        className="px-5 pl-8 py-3 placeholder:text-[#B3B3B3]"
                      />
                    </FormControl>
                    <span className="absolute left-5 top-0 h-full flex items-center text-[#B3B3B3]">
                      $
                    </span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#696868] font-semibold">Date</FormLabel>
                  <FormControl>
                    <Input {...field} type="date" max={localToday()} className="px-5 py-3" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {direction === "out" && (
            <FormField
              control={form.control}
              name="recurring"
              render={({ field }) => (
                <FormItem>
                  <label className="flex items-start gap-3 text-[0.875rem] text-[#201F24] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="mt-0.5 size-4 accent-[#277C78]"
                    />
                    <span>
                      <span className="font-bold">Recurring monthly bill</span>
                      <span className="block text-[0.75rem] text-[#696868]">
                        Shows on Recurring Bills, and the background worker adds it again on this
                        day each month.
                      </span>
                    </span>
                  </label>
                </FormItem>
              )}
            />
          )}

          {serverError && (
            <p role="alert" className="text-[0.875rem] text-[#C94736]">
              {serverError}
            </p>
          )}

          <Button type="submit" disabled={form.formState.isSubmitting} className="w-full p-4">
            {form.formState.isSubmitting ? "Adding..." : "Add Transaction"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
