"use client";
import Link from "next/link";
import { BalanceForm } from "@/components/forms/balance-form";

export function SetupCard() {
  return (
    <div className="bg-white rounded-xl w-full max-w-[560px] px-5 py-6 sm:p-8 space-y-8">
      <div className="space-y-3">
        <p className="text-[0.75rem] font-bold uppercase tracking-wide text-[#277C78]">
          Welcome
        </p>
        <h1 className="text-[2rem] font-bold text-[#201F24]">How much do you have?</h1>
        <p className="text-[0.875rem] text-[#696868]">
          Enter your current balance and the app will track it from here. Every transaction you
          add moves it up or down. You can change it any time from Account in the menu.
        </p>
      </div>
      <BalanceForm
        submitLabel="Continue"
        // A full page load, like after login, so the app's stores start fresh.
        onSaved={() => (window.location.href = "/")}
      />
      <p className="text-center text-[0.875rem]">
        <Link href="/" className="text-[#696868] underline hover:text-[#201F24]">
          Skip for now
        </Link>
      </p>
    </div>
  );
}
