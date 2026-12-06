"use client";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ends the session (POST /api/auth/logout) and goes to the login page. */
export function LogoutButton({
  className,
  showLabel = true,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    // A full page load (not router.push) clears every store's in-memory data.
    window.location.href = "/login";
  }
  return (
    <button
      type="button"
      onClick={logout}
      className={cn("flex items-center gap-3 text-[#B3B3B3] hover:text-white", className)}
    >
      <LogOut className="size-5 shrink-0" aria-hidden="true" />
      {showLabel ? <span>Log Out</span> : <span className="sr-only">Log Out</span>}
    </button>
  );
}
