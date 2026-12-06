// lib/api-client.ts: how the browser talks to the API. Every store and page goes through api(),
// so 401 handling, error messages and the cents <-> dollars conversion live in one place.
import type { Transaction } from "@/@types/data-types";
import type { ApiTransaction } from "@/lib/queries";
import type { BillStatus } from "@/lib/bills";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers: options.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: "same-origin", // send the session cookie
  });

  if (response.status === 401 && !path.startsWith("/api/auth/")) {
    // The session expired or was deleted: clear the cookie and go to the login page.
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
    throw new ApiError(401, "Please log in.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(response.status, data.error ?? "Something went wrong.");
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

// The API speaks whole cents (no rounding errors); the UI was built around dollars.
export const toCents = (dollars: number) => Math.round(dollars * 100);
export const toDollars = (cents: number) => cents / 100;

export function toTransaction(t: ApiTransaction): Transaction {
  return {
    avatar: t.avatar,
    name: t.name,
    category: t.category,
    date: t.occurredAt,
    amount: toDollars(t.amountCents),
    recurring: t.recurring,
  };
}

export type RecurringBill = Transaction & { status: BillStatus };
