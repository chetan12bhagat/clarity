"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { absoluteUrl } from "@/lib/site";
import { BrandLogo } from "@/components/brand-logo";
import { ErrorState } from "@/components/ui/state-blocks";
import type { Branch } from "@/lib/types";

function getPasswordStrength(pw: string): { label: string; score: number } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Too short", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] ?? "Weak" };
}

export function RegisterForm({ branches }: { branches: Branch[] }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [year, setYear] = useState(2);
  const [semester, setSemester] = useState(4);

  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleGoogleSignup() {
    setError(null);
    const supabase = createBrowserSupabase();
    if (!supabase) {
      router.push("/onboarding");
      return;
    }
    setLoading(true);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: absoluteUrl("/auth/callback") },
    });
    if (oauthErr) {
      setError("Could not start Google signup. Please try again.");
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          branchId,
          year,
          semester,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create account.");
        setLoading(false);
        return;
      }

      if (data.requiresVerification) {
        setVerificationSent(true);
        setLoading(false);
        return;
      }

      router.push(data.redirectTo ?? "/home");
      router.refresh();
    } catch {
      setError("Network error during registration. Please try again.");
      setLoading(false);
    }
  }

  if (verificationSent) {
    return (
      <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-surface p-8 text-center shadow-clarity">
        <h1 className="font-heading text-2xl font-semibold text-text">Verify your college email</h1>
        <p className="mt-2 text-sm text-text-muted">
          We sent a verification link to <strong>{email}</strong>. Open that link to activate your
          student account before signing in.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-accent-text hover:bg-accent-hover"
        >
          Back to Sign in
        </Link>
      </div>
    );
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
        <h1 className="mt-3 font-heading text-2xl font-semibold text-text">
          Join Clarity free
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Create your student account to save your branch, papers, and syllabus progress.
        </p>
      </div>

      <div className="mt-6 space-y-4">
        <button
          type="button"
          onClick={handleGoogleSignup}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text hover:bg-surface-tinted"
        >
          Continue with Google
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-border" />
          <span className="mx-3 shrink text-xs text-text-subtle">or register with email</span>
          <div className="flex-grow border-t border-border" />
        </div>

        {error && (
          <ErrorState
            title="Registration failed"
            description={error}
            fixHint="Use a valid college email and a password of at least 8 characters."
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-text">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Deshmukh"
              className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-text">
              College email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@college.edu"
              className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-text">
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-border bg-bg py-2.5 pl-3.5 pr-10 text-sm text-text"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password && (
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-full ${
                        strength.score >= idx ? "bg-accent" : "bg-surface-tinted"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-text-muted">Strength: {strength.label}</p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="reg-branch" className="block text-sm font-medium text-text">
              Branch
            </label>
            <select
              id="reg-branch"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-year" className="block text-sm font-medium text-text">
                Year
              </label>
              <select
                id="reg-year"
                value={year}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  setYear(y);
                  setSemester(y * 2);
                }}
                className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-text"
              >
                <option value={1}>Year 1</option>
                <option value={2}>Year 2</option>
                <option value={3}>Year 3</option>
                <option value={4}>Year 4</option>
              </select>
            </div>
            <div>
              <label htmlFor="reg-sem" className="block text-sm font-medium text-text">
                Semester
              </label>
              <select
                id="reg-sem"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-text"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text hover:bg-accent-hover disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create student account"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-xs text-text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-accent underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
