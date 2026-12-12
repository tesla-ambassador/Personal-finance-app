"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

/** Link to /account (set your current balance). Styled like LogoutButton, which sits next to it. */
export function AccountLink({
  className,
  showLabel = true,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const active = usePathname() === "/account";
  return (
    <Link
      href="/account"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 hover:text-white",
        active ? "text-white" : "text-[#B3B3B3]",
        className,
      )}
    >
      <Wallet className="size-5 shrink-0" aria-hidden="true" />
      {showLabel ? <span>Account</span> : <span className="sr-only">Account</span>}
    </Link>
  );
}
