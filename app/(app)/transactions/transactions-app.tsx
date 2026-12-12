"use client";
import React from "react";
import { Plus } from "lucide-react";
import { TransactionDataTable } from "@/components/data-tables/transactions-data-table";
import { transactionsColumns } from "@/components/data-tables/transactions-columns";
import { PageHeader } from "@/components/page-headers";
import { TransactionForm } from "@/components/forms/transaction-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function TransactionsApp() {
  // Bumped after a transaction is added, so the table asks the API for its rows again.
  const [refreshKey, setRefreshKey] = React.useState(0);

  return (
    <div className="min-h-screen w-full pb-24 lg:pb-12">
      <PageHeader
        containsForm={false}
        pageName="Transactions"
        action={
          <Dialog>
            <DialogTrigger asChild>
              <Button className="p-4 bg-[#201F24] text-white text-[0.875rem] flex items-center gap-1">
                <Plus />
                <span>Add Transaction</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader className="sr-only">
                <DialogTitle>Add Transaction</DialogTitle>
                <DialogDescription>Record money you spent or received.</DialogDescription>
              </DialogHeader>
              <TransactionForm onAdded={() => setRefreshKey((k) => k + 1)} />
            </DialogContent>
          </Dialog>
        }
      />
      <div className="bg-white p-5 sm:p-8 rounded-lg mx-auto xl:w-full">
        <TransactionDataTable columns={transactionsColumns} refreshKey={refreshKey} />
      </div>
    </div>
  );
}
