// lib/validation.ts: what each API accepts. The server checks everything, even though the
// forms check too: anyone can send a request without using our forms.
import { z } from "zod";
import { budgetCategories, themeObject } from "@/lib/constants";

const cents = z.number().int().positive().max(100_000_000); // up to $1,000,000.00
const theme = z.enum(Object.values(themeObject) as [string, ...string[]]);

export const signupSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.email().max(200).transform((e) => e.toLowerCase()),
  password: z.string().min(8).max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

export const potSchema = z.object({
  name: z.string().trim().min(2).max(30),
  targetCents: cents,
  theme,
});

export const budgetSchema = z.object({
  category: z.enum(budgetCategories as [string, ...string[]]),
  maximumCents: cents,
  theme,
});

export const moneyMoveSchema = z.object({ amountCents: cents });

// The balance can be negative (an overdrawn account), so this isn't `cents`.
export const accountSchema = z.object({
  currentBalanceCents: z.number().int().min(-100_000_000).max(100_000_000),
});

/** Today as YYYY-MM-DD in UTC, plus one day so someone ahead of UTC can still pick their today. */
function latestAllowedDate(): string {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const newTransactionSchema = z
  .object({
    name: z.string().trim().min(1).max(40),
    category: z.enum(budgetCategories as [string, ...string[]]),
    // Signed like the database: money in > 0, money out < 0. Zero isn't a transaction.
    amountCents: z
      .number()
      .int()
      .min(-100_000_000)
      .max(100_000_000)
      .refine((n) => n !== 0, "Amount can't be zero."),
    occurredOn: z.iso.date(), // "2026-12-12"; ISO dates compare correctly as strings
    recurring: z.boolean().default(false),
  })
  .refine((t) => t.occurredOn <= latestAllowedDate(), {
    path: ["occurredOn"],
    message: "Date can't be in the future.",
  })
  .refine((t) => !t.recurring || t.amountCents < 0, {
    path: ["recurring"],
    message: "Only money going out can be a recurring bill.",
  });

export const TRANSACTION_SORTS = {
  "date.desc": "occurred_at DESC",
  "date.asc": "occurred_at ASC",
  "name.asc": "name ASC",
  "name.desc": "name DESC",
  "amount.asc": "amount_cents ASC",
  "amount.desc": "amount_cents DESC",
} as const;

export const transactionsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().max(50).optional(),
  sort: z.enum(Object.keys(TRANSACTION_SORTS) as [keyof typeof TRANSACTION_SORTS]).catch("date.desc"),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(10),
});
