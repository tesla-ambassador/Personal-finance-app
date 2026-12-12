import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import {
  accountSchema,
  newTransactionSchema,
  potSchema,
  transactionsQuerySchema,
} from "./validation";

describe("passwords", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).toMatch(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("wrong horse", hash)).toBe(false);
  });
  it("salts every hash, so the same password hashes differently", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });
  it("rejects a stored value in an unknown format", async () => {
    expect(await verifyPassword("x", "md5:abc")).toBe(false);
  });
});

describe("transactions query", () => {
  it("falls back to defaults for bad sort and page values", () => {
    expect(transactionsQuerySchema.parse({ sort: "DROP TABLE", page: "abc" })).toMatchObject({
      sort: "date.desc",
      page: 1,
      pageSize: 10,
    });
    expect(transactionsQuerySchema.parse({ page: "-5" }).page).toBe(1);
  });
  it("caps the page size", () => {
    expect(transactionsQuerySchema.parse({ pageSize: "5000" }).pageSize).toBe(10);
    expect(transactionsQuerySchema.parse({ pageSize: "25" }).pageSize).toBe(25);
  });
});

describe("pot validation", () => {
  it("accepts a valid pot and rejects unknown themes and non-whole cents", () => {
    expect(potSchema.safeParse({ name: "Trip", targetCents: 50000, theme: "#277C78" }).success).toBe(true);
    expect(potSchema.safeParse({ name: "Trip", targetCents: 50000, theme: "red" }).success).toBe(false);
    expect(potSchema.safeParse({ name: "Trip", targetCents: 10.5, theme: "#277C78" }).success).toBe(false);
  });
});

describe("account validation", () => {
  it("accepts negative balances but not fractions of a cent", () => {
    expect(accountSchema.safeParse({ currentBalanceCents: -5000 }).success).toBe(true);
    expect(accountSchema.safeParse({ currentBalanceCents: 10.5 }).success).toBe(false);
    expect(accountSchema.safeParse({ currentBalanceCents: 1_000_000_000 }).success).toBe(false);
  });
});

describe("new transaction validation", () => {
  const valid = {
    name: "Rent",
    category: "Bills",
    amountCents: -120000,
    occurredOn: "2026-01-01",
    recurring: true,
  };
  it("accepts a valid transaction and defaults recurring to false", () => {
    expect(newTransactionSchema.safeParse(valid).success).toBe(true);
    const income = { name: "Salary", category: "General", amountCents: 5000, occurredOn: "2026-01-01" };
    expect(newTransactionSchema.parse(income).recurring).toBe(false);
  });
  it("rejects zero amounts, unknown categories and bad dates", () => {
    expect(newTransactionSchema.safeParse({ ...valid, amountCents: 0 }).success).toBe(false);
    expect(newTransactionSchema.safeParse({ ...valid, category: "Crypto" }).success).toBe(false);
    expect(newTransactionSchema.safeParse({ ...valid, occurredOn: "12/01/2026" }).success).toBe(false);
  });
  it("rejects dates in the future", () => {
    expect(newTransactionSchema.safeParse({ ...valid, occurredOn: "2999-01-01" }).success).toBe(false);
  });
  it("only allows money going out to be recurring", () => {
    expect(newTransactionSchema.safeParse({ ...valid, amountCents: 300000 }).success).toBe(false);
  });
});
