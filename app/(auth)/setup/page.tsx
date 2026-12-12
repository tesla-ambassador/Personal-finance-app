// /setup: the step right after signup. It isn't in proxy.ts's PUBLIC_PAGES, so you need to be
// logged in to see it. It sits in the (auth) group only to share that layout (no sidebar yet).
import type { Metadata } from "next";
import { SetupCard } from "./setup-card";

export const metadata: Metadata = { title: "Set Up | Personal Finance App" };

export default function SetupPage() {
  return <SetupCard />;
}
