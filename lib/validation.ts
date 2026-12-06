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
