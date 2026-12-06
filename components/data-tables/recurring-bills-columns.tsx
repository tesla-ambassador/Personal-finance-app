"use client";

import React from "react";
import {
  ColumnDef,
} from "@tanstack/react-table";
import { type ListTableFeatures } from "@/lib/table-features";
import { getOrdinalSuffix } from "@/hooks/recurring-dates-formatter";
import type { BillStatus } from "@/lib/bills";
import { BillDueIcon, BillPaidIcon } from "../icons/success-error-icons";

export type RecurringBills = {
  avatar: string;
  name: string;
  category: string;
  date: string;
  amount: number;
  recurring: boolean;
  /** Worked out by the API from the bill's due day (see lib/bills.ts). */
  status: BillStatus;
};

export const recurringBillsColumns: ColumnDef<ListTableFeatures, RecurringBills>[] = [
  {
    accessorKey: "name",
    header: "Bill Title",
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-3">
          <div className="rounded-full overflow-hidden w-10 h-10">
            <img
              src={row.original.avatar.replace("assets/", "")}
              alt="Profile"
              className="object-cover object-center"
            />
          </div>
          <span>{row.getValue("name")}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "date",
    header: () => <div>Due Date</div>,
    cell: ({ row }) => {
      const date = new Date(row.getValue("date"));
      const formattedDate = new Intl.DateTimeFormat("en-Us", {
        day: "numeric",
      }).format(date);

      const status = row.original.status;

      return (
        <div
          className={`${status === "paid" && "text-[#277C78]"} ${
            status === "dueSoon" && "text-[#C94736]"
          }`}
        >
          <div className="flex gap-3 items-center">
            <span>
              Monthly-
              {formattedDate + getOrdinalSuffix(parseInt(formattedDate))}
            </span>
            <div>
              {status === "paid" && <BillPaidIcon />}
              {status === "dueSoon" && <BillDueIcon />}
            </div>
          </div>
        </div>
      );
    },
    sortFn: "datetime",
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-end">Amount</div>,
    cell: ({ row }) => {
      const amount = Math.abs(parseFloat(row.getValue("amount")));
      const formatted = new Intl.NumberFormat("en-Us", {
        style: "currency",
        currency: "USD",
      }).format(amount);

      return (
        <div
          className={`font-semibold text-right ${
            row.original.status === "paid" && "text-[#201F24]"
          } ${row.original.status === "dueSoon" && "text-[#C94736]"}`}
        >
          {formatted}
        </div>
      );
    },
  },
];
