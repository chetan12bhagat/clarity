"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { absoluteUrl } from "@/lib/site";
import { BrandLogo } from "@/components/brand-logo";
import { ErrorState } from "@/components/ui/state-blocks";

type LoginTab = "student" | "admin";
const TAB_STORAGE_KEY = "clarity-login-tab";

export interface DemoAccountOption {
  label: string;
  tab: "student" | "admin";
  email: string;
  password: string;
}

export function LoginForm({ demoAccounts }: { demoAccounts?: DemoAccountOption[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");

  const [tab, setTab] = useState<LoginTab>(roleParam === "admin" ? "admin" : "student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [needsTotpStep, setNeedsTotpStep] = useState(false);

  const [loading, setLoading] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (roleParam === "admin") {
        setTab("admin");
        return;
      }
      try {
        const saved = localStorage.getItem(TAB_STORAGE_KEY);
        if (saved === "admin" || saved === "student") {
          setTab(saved);
        }
      } catch {
        // Ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, [roleParam]);

  function selectTab(next: LoginTab) {
    setTab(next);
    setError(null);
    setStatusLabel(null);
    setNeedsTotpStep(false);
    try {
      localStorage.setItem(TAB_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }

  function handleTabKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      selectTab(tab === "student" ? "admin" : "student");
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    const supabase = createBrowserSupabase();
    if (!supabase) {
      router.push("/onboarding");
      return;
    }
    setLoading(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: absoluteUrl("/auth/callback") },
    });
    if (oauthError) {
      setError("Could not start Google sign-in. Please try again.");
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);
    if (!email.trim()) {
      setError("Enter your email address above first, then click Forgot password.");
      return;
    }
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setStatusLabel("Password reset links are available when Supabase is connected.");
      return;
    }
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: absoluteUrl("/login"),
    });
    if (resetErr) {
      setError("Could not send password reset email. Please check your address.");
    } else {
      setStatusLabel("If an account matches that email, a password reset link has been sent.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusLabel(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setLoading(true);

    if (needsTotpStep && tab === "admin") {
      const supabase = createBrowserSupabase();
      if (supabase) {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totp = factors?.totp?.find((f) => f.status === "verified");
        if (totp) {
          const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
            factorId: totp.id,
          });
          if (chErr || !challenge) {
            setError("Could not verify authenticator code. Try again.");
            setLoading(false);
            return;
          }
          const { error: verErr } = await supabase.auth.mfa.verify({
            factorId: totp.id,
            challengeId: challenge.id,
            code: totpCode.trim(),
          });
          if (verErr) {
            setError("Invalid 6-digit authenticator code. Check your app and try again.");
            setLoading(false);
            return;
          }
        }
      }
      setStatusLabel("Signed in");
      router.push("/admin");
      router.refresh();
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password, tab }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Email or password is incorrect.");
        setLoading(false);
        return;
      }

      if (tab === "admin" && data.role === "admin" && !data.requiresMfa && configured) {
        setNeedsTotpStep(true);
        setLoading(false);
        return;
      }

      setStatusLabel("Signed in");
      router.push(data.redirectTo ?? (tab === "admin" ? "/admin" : "/home"));
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-clarity sm:p-8">
      <div className="text-center">
        <div className="mb-3 flex justify-center">
          <BrandLogo size="auth" />
        </div>
        <Link href="/" className="font-heading text-3xl font-semibold text-accent">
          Clarity
        </Link>

        {/* Segmented Student / Admin Toggle */}
        <div
          role="tablist"
          aria-label="Account type"
          onKeyDown={handleTabKeyDown}
          className="mt-5 grid grid-cols-2 rounded-full border border-border bg-surface-tinted p-1"
        >
          {(["student", "admin"] as const).map((item) => {
            const active = tab === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(item)}
                className={`rounded-full py-2 text-xs font-medium capitalize transition-colors ${
                  active
                    ? "bg-accent text-accent-text shadow-clarity-sm"
                    : "text-text-muted hover:text-text"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <h1 className="mt-5 font-heading text-2xl font-semibold text-text">
          {tab === "student" ? "Welcome back" : "Admin sign in"}
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          {tab === "student"
            ? "Sign in to open your papers, syllabus and practicals."
            : "For faculty and approved administrators only."}
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {tab === "student" && (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-full border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text transition-colors hover:bg-surface-tinted disabled:opacity-55"
            >
              Continue with Google
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink text-xs text-text-subtle">or with college email</span>
              <div className="flex-grow border-t border-border" />
            </div>
          </>
        )}

      {error && (
          <ErrorState
            title="Sign-in failed"
            description={error}
            fixHint="Check your credentials and selected tab, or reset your password."
          />
        )}

        {statusLabel && (
          <div
            role="status"
            className="rounded-2xl border border-accent/30 bg-accent-soft p-3.5 text-center text-sm font-medium text-accent"
          >
            {statusLabel}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-text">
              {tab === "student" ? "College email" : "Work email"}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tab === "student" ? "name@college.edu" : "faculty@college.edu"}
              className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-text">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-border bg-bg py-2.5 pl-3.5 pr-10 text-sm text-text"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {tab === "admin" && needsTotpStep && (
            <div className="rounded-2xl border border-accent/30 bg-accent-soft p-4">
              <label
                htmlFor="admin-totp"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                6-digit authenticator code
              </label>
              <input
                id="admin-totp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="000000"
                className="mt-2 w-full rounded-xl border border-border bg-surface px-3.5 py-2 font-mono text-center text-base tracking-widest text-text"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs font-medium text-accent hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {loading ? "Signing in…" : statusLabel === "Signed in" ? "Signed in" : "Sign in"}
          </button>
        </form>
      </div>

      {tab === "student" ? (
        <p className="mt-6 text-center text-xs text-text-muted">
          New here?{" "}
          <Link href="/register" className="font-medium text-accent underline underline-offset-4">
            Join Clarity free
          </Link>
        </p>
      ) : (
        <p className="mt-6 rounded-xl bg-surface-tinted p-3 text-center text-xs text-text-muted">
          Admin accounts are created by an existing admin. If you need access, contact your
          department administrator.
        </p>
      )}

      {demoAccounts && demoAccounts.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-surface-tinted p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Demo accounts
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  selectTab(acc.tab);
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
                className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:border-border-strong"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
