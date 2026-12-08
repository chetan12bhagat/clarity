"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { ErrorState } from "@/components/ui/state-blocks";

const BACKUP_CODES = [
  "CLR-8421-9042",
  "CLR-3194-7720",
  "CLR-5518-2901",
  "CLR-7063-4419",
];

export function AdminMfaEnroll() {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function enroll() {
      const supabase = createBrowserSupabase();
      if (!supabase) return;
      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Clarity Admin Authenticator",
      });
      if (cancelled) return;
      if (enrollErr || !data) {
        setError(enrollErr?.message ?? "Could not start MFA enrollment.");
        return;
      }
      setFactorId(data.id);
      setQrSvg(data.totp.qr_code);
      setSecret(data.totp.secret);
    }
    enroll();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createBrowserSupabase();
    if (!supabase || !factorId) {
      router.push("/admin");
      return;
    }
    setVerifying(true);
    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
      factorId,
    });
    if (chErr || !challenge) {
      setError(chErr?.message ?? "Could not create MFA challenge.");
      setVerifying(false);
      return;
    }
    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    if (verErr) {
      setError("Invalid 6-digit code. Check your authenticator app and try again.");
      setVerifying(false);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface p-6 shadow-clarity sm:p-8">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        Admin Two-Factor Setup
      </div>
      <h1 className="mt-2 font-heading text-2xl font-semibold text-text">
        Set up your authenticator app
      </h1>
      <p className="mt-1.5 text-sm text-text-muted">
        All admin accounts require TOTP two-factor authentication before accessing the moderation
        panel.
      </p>

      {error && (
        <div className="mt-4">
          <ErrorState
            title="MFA verification failed"
            description={error}
            fixHint="Scan the QR code in Google Authenticator or 1Password, then enter the 6-digit code."
          />
        </div>
      )}

      {qrSvg && (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-border bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrSvg} alt="TOTP QR code for Clarity Admin" className="h-44 w-44" />
          {secret && (
            <p className="mt-2 font-mono text-[11px] text-neutral-600">Secret: {secret}</p>
          )}
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-border bg-surface-tinted p-4">
        <p className="text-xs font-semibold text-text">Backup codes (save safely)</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-xs text-text-muted">
          {BACKUP_CODES.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </div>

      <form onSubmit={handleVerify} className="mt-5 space-y-4">
        <div>
          <label htmlFor="mfa-code" className="block text-sm font-medium text-text">
            Enter 6-digit code
          </label>
          <input
            id="mfa-code"
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="000000"
            className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-center font-mono text-base tracking-widest text-text"
          />
        </div>
        <button
          type="submit"
          disabled={verifying}
          className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text hover:bg-accent-hover disabled:opacity-60"
        >
          {verifying ? "Verifying…" : "Verify & open Admin"}
        </button>
      </form>
    </div>
  );
}
