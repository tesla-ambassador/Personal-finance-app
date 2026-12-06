import { afterEach, describe, expect, it } from "vitest";
import { appToday, billStatus, monthKey, summarizeBills } from "./bills";

const today = new Date("2024-08-19T12:00:00Z");

describe("billStatus", () => {
  it("marks a bill whose day has passed as paid", () => {
    expect(billStatus(new Date("2024-08-04T11:15:22Z"), today)).toBe("paid");
  });
  it("marks a bill due today or within 5 days as due soon", () => {
    expect(billStatus(new Date("2024-08-19T08:00:00Z"), today)).toBe("dueSoon");
    expect(billStatus(new Date("2024-07-24T10:05:42Z"), today)).toBe("dueSoon");
  });
  it("marks a bill more than 5 days away as upcoming", () => {
    expect(billStatus(new Date("2024-07-25T10:05:42Z"), today)).toBe("upcoming");
  });
});

describe("summarizeBills", () => {
  it("counts and totals each status, ignoring the sign", () => {
    const summary = summarizeBills([
      { amountCents: -1000, status: "paid" },
      { amountCents: -2999, status: "dueSoon" },
      { amountCents: -2999, status: "dueSoon" },
    ]);
    expect(summary.paid).toEqual({ count: 1, totalCents: 1000 });
    expect(summary.dueSoon).toEqual({ count: 2, totalCents: 5998 });
    expect(summary.upcoming).toEqual({ count: 0, totalCents: 0 });
  });
});

describe("appToday and monthKey", () => {
  const original = process.env.APP_TODAY;
  afterEach(() => {
    if (original === undefined) delete process.env.APP_TODAY;
    else process.env.APP_TODAY = original;
  });

  it("defaults to the sample data's date", () => {
    delete process.env.APP_TODAY;
    expect(appToday().toISOString()).toBe("2024-08-19T12:00:00.000Z");
  });
  it("can be set to another day", () => {
    process.env.APP_TODAY = "2024-09-03";
    expect(monthKey(appToday())).toBe("2024-09-01");
  });
  it("rejects a date it can't read", () => {
    process.env.APP_TODAY = "someday";
    expect(() => appToday()).toThrow();
  });
});
