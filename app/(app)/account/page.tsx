// /account: change your current balance after setup. Same form as /setup, inside the app layout.
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-headers";
import { BalanceForm } from "@/components/forms/balance-form";

export const metadata: Metadata = { title: "Account | Personal Finance App" };

export default function AccountPage() {
  return (
    <div className="min-h-screen w-full pb-24 lg:pb-12">
      <PageHeader containsForm={false} pageName="Account" />
      <div className="bg-white p-5 sm:p-8 rounded-lg max-w-[560px] space-y-6">
        <div className="space-y-2">
          <h2 className="text-[1.25rem] font-bold text-[#201F24]">Current balance</h2>
          <p className="text-[0.875rem] text-[#696868]">
            If the app&apos;s balance doesn&apos;t match your bank, enter the right figure here.
            Your transactions stay as they are; only the starting point changes.
          </p>
        </div>
        <BalanceForm />
      </div>
    </div>
  );
}
