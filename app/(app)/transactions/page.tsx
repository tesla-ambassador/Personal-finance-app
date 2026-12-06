import React, { Suspense } from "react";
import { TransactionsApp } from "./transactions-app";

export default function Transactions() {
  return (
    <Suspense>
      <TransactionsApp />
    </Suspense>
  );
}
