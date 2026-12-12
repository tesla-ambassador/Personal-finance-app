"use client";
// The login and signup form. Posts to /api/auth/login or /api/auth/signup; on success the
// server has set the session cookie, so we load the app.
import React from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-client";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    if (mode === "signup" && String(body.password).length < 8) {
      setError("Passwords must be at least 8 characters.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await api(`/api/auth/${mode}`, { method: "POST", body });
      // Full page load so every page starts fresh with the new session. New accounts
      // go to /setup first to enter their current balance.
      window.location.href = mode === "signup" ? "/setup" : "/";
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  const isLogin = mode === "login";
  return (
    <div className="bg-white rounded-xl w-full max-w-[560px] px-5 py-6 sm:p-8 space-y-8">
      <h1 className="text-[2rem] font-bold text-[#201F24]">{isLogin ? "Login" : "Sign Up"}</h1>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {!isLogin && (
          <Field label="Name" name="name" autoComplete="name" />
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <div className="space-y-1">
          <Label htmlFor="password" className="block text-[0.75rem] font-bold text-[#696868]">
            {isLogin ? "Password" : "Create Password"}
          </Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              className="border-[#98908B] px-5 py-3 pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#201F24]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {!isLogin && (
            <p className="text-right text-[0.75rem] text-[#696868]">
              Passwords must be at least 8 characters
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-[0.875rem] text-[#C94736]">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={pending}
          className="w-full p-4 bg-[#201F24] text-white font-bold text-[0.875rem]"
        >
          {pending ? "Please wait..." : isLogin ? "Login" : "Create Account"}
        </Button>
      </form>
      <p className="text-center text-[0.875rem] text-[#696868]">
        {isLogin ? "Need to create an account? " : "Already have an account? "}
        <Link href={isLogin ? "/signup" : "/login"} className="font-bold text-[#201F24] underline">
          {isLogin ? "Sign Up" : "Login"}
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name} className="block text-[0.75rem] font-bold text-[#696868]">
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        className="border-[#98908B] px-5 py-3"
      />
    </div>
  );
}
