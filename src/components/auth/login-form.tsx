"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ErrorState } from "@/components/ui/state-blocks";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  async function handleGoogleLogin() {
    setError(null);
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setError("Supabase authentication is not configured in this environment.");
      return;
    }
    setLoading(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim() || !password.trim()) {
      setError("Please enter both your college email and password.");
      return;
    }

    const supabase = createBrowserSupabase();
    if (!supabase) {
      router.push("/onboarding");
      return;
    }

    setLoading(true);

    if (mode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() || email.split("@")[0] },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      setLoading(false);
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (data.session) {
        router.push("/onboarding");
        router.refresh();
      } else {
        setMessage(
          "Account created. Check your college email for the confirmation link, then sign in."
        );
      }
      return;
    }

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const userId = data.user?.id;
    if (userId) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("branch_id, semester")
        .eq("id", userId)
        .maybeSingle();

      router.push(profile?.branch_id && profile?.semester ? "/home" : "/onboarding");
      router.refresh();
    } else {
      router.push("/home");
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity sm:p-8">
      <div className="text-center">
        <Link href="/" className="font-heading text-3xl font-medium text-accent">
          Clarity
        </Link>
        <h1 className="mt-3 font-heading text-2xl font-medium text-text">
          {mode === "signup" ? "Create your study account" : "Welcome back"}
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          {mode === "signup"
            ? "Use Google or your college email to save your branch and progress."
            : "Sign in to open your saved branch, papers, and unit checklist."}
        </p>
      </div>

      {!configured && (
        <div className="mt-5 rounded-[var(--radius-md)] border border-border bg-surface-tinted p-4 text-xs text-text-muted">
          <p className="font-medium text-text">Local preview mode active</p>
          <p className="mt-1">
            Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
            <code className="font-mono">.env.local</code> for live Google &amp; email auth.
          </p>
          <button
            type="button"
            onClick={() => router.push("/onboarding")}
            className="mt-3 inline-flex rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-text hover:bg-accent-hover"
          >
            Continue in preview mode
          </button>
        </div>
      )}

      <div className="mt-6 space-y-4">
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || !configured}
          className="flex w-full items-center justify-center gap-2.5 rounded-full border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text transition-colors hover:bg-surface-tinted disabled:cursor-not-allowed disabled:opacity-55"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
            />
          </svg>
          Continue with Google
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-border" />
          <span className="mx-3 shrink text-xs text-text-subtle">or with college email</span>
          <div className="flex-grow border-t border-border" />
        </div>

        {error && (
          <ErrorState
            title="Could not sign in"
            description={error}
            fixHint="Double-check your college email and password, or switch between Sign in and Create account."
          />
        )}

        {message && (
          <div
            role="status"
            className="rounded-[var(--radius-md)] border border-accent/30 bg-accent-soft p-4 text-sm text-text"
          >
            {message}
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label htmlFor="full-name" className="block text-sm font-medium text-text">
                Full name
              </label>
              <input
                id="full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Deshmukh"
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle"
              />
            </div>
          )}

          <div>
            <label htmlFor="college-email" className="block text-sm font-medium text-text">
              College email
            </label>
            <input
              id="college-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@college.edu"
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-text">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {loading
              ? mode === "signup"
                ? "Creating account…"
                : "Signing in…"
              : mode === "signup"
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-xs text-text-muted">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="font-medium text-accent underline underline-offset-4"
            >
              Sign in
            </button>
          </>
        ) : (
          <>
            New to Clarity?{" "}
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="font-medium text-accent underline underline-offset-4"
            >
              Join free
            </button>
          </>
        )}
      </p>
    </div>
  );
}
