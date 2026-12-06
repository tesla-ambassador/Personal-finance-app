import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import { potSchema, transactionsQuerySchema } from "./validation";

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
