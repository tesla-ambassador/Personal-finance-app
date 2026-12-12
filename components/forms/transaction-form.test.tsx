import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TransactionForm, localToday } from "./transaction-form";
import { parseDollars } from "./balance-form";
import { Dialog } from "@/components/ui/dialog";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  api,
}));

// jsdom doesn't implement these browser methods, and Radix Select calls them when it opens.
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

function renderForm(onAdded = vi.fn()) {
  render(
    <Dialog>
      <TransactionForm onAdded={onAdded} />
    </Dialog>,
  );
  return onAdded;
}

describe("TransactionForm", () => {
  afterEach(() => {
    cleanup();
    api.mockReset();
  });

  it("shows validation messages and does not submit when empty", async () => {
    renderForm();
    await userEvent.click(screen.getByRole("button", { name: /add transaction/i }));
    expect(await screen.findByText(/enter who it was paid to/i)).toBeInTheDocument();
    expect(screen.getByText(/choose a category/i)).toBeInTheDocument();
    expect(screen.getByText(/enter an amount like/i)).toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();
  });

  it("sends money in as a positive amount in cents", async () => {
    api.mockResolvedValue({});
    const onAdded = renderForm();
    await userEvent.click(screen.getByRole("radio", { name: /money in/i }));
    await userEvent.type(screen.getByLabelText(/received from/i), "Employer Ltd");
    // Radix Select: open it, then pick the option.
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "General" }));
    await userEvent.type(screen.getByLabelText(/amount/i), "1250.50");
    await userEvent.click(screen.getByRole("button", { name: /add transaction/i }));

    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(api).toHaveBeenCalledWith("/api/transactions", {
      method: "POST",
      body: {
        name: "Employer Ltd",
        category: "General",
        amountCents: 125050,
        occurredOn: localToday(),
        recurring: false,
      },
    });
  });

  it("shows the server's error and keeps the form open", async () => {
    api.mockRejectedValue(new Error("Too many requests."));
    const onAdded = renderForm();
    await userEvent.type(screen.getByLabelText(/paid to/i), "Green Grocers");
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Groceries" }));
    await userEvent.type(screen.getByLabelText(/amount/i), "40");
    await userEvent.click(screen.getByRole("button", { name: /add transaction/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests.");
    expect(onAdded).not.toHaveBeenCalled();
    expect(api.mock.calls[0][1].body.amountCents).toBe(-4000);
  });
});

describe("parseDollars", () => {
  it("reads amounts with $, commas and minus signs", () => {
    expect(parseDollars("$1,234.50")).toBe(1234.5);
    expect(parseDollars("-20")).toBe(-20);
    expect(parseDollars("12.345")).toBeNull();
    expect(parseDollars("abc")).toBeNull();
  });
});

describe("localToday", () => {
  it("formats the local date as YYYY-MM-DD", () => {
    expect(localToday(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});
