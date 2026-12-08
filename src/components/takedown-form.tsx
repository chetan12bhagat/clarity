"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { ErrorState } from "@/components/ui/state-blocks";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function TakedownForm() {
  const [subjectName, setSubjectName] = useState("");
  const [reason, setReason] = useState("Copyright / takedown request");
  const [details, setDetails] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const supabase = createBrowserSupabase();
    if (supabase) {
      const { error: err } = await supabase.from("reports").insert({
        subject_name: subjectName.trim() || null,
        reason,
        details: details.trim() || null,
        contact_email: contactEmail.trim() || null,
        status: "open",
      });
      if (err) {
        setError(err.message);
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(false);
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent-soft p-6"
      >
        <div className="flex items-start gap-3">
          <Check className="mt-0.5 h-5 w-5 text-accent" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-xl font-medium text-text">Request submitted</h2>
            <p className="mt-1 text-sm text-text-muted">
              Our moderation desk has logged your wrong-file or takedown request and will act on it
              promptly.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm"
    >
      {error && (
        <ErrorState
          title="Could not submit request"
          description={error}
          fixHint="Please retry or email clarity-desk@college.edu directly."
        />
      )}

      <div>
        <label htmlFor="td-subject" className="block text-sm font-medium text-text">
          Subject / Paper title
        </label>
        <input
          id="td-subject"
          type="text"
          required
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          placeholder="e.g. Operating Systems — End-Sem May 2024"
          className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
        />
      </div>

      <div>
        <label htmlFor="td-reason" className="block text-sm font-medium text-text">
          Request type
        </label>
        <select
          id="td-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
        >
          <option>Copyright / takedown request</option>
          <option>Wrong subject or semester</option>
          <option>Corrupted or unreadable PDF</option>
          <option>Outdated syllabus attribution</option>
        </select>
      </div>

      <div>
        <label htmlFor="td-email" className="block text-sm font-medium text-text">
          Your contact email
        </label>
        <input
          id="td-email"
          type="email"
          required
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          placeholder="name@college.edu"
          className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
        />
      </div>

      <div>
        <label htmlFor="td-details" className="block text-sm font-medium text-text">
          Details
        </label>
        <textarea
          id="td-details"
          rows={3}
          required
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe the issue or provide the URL of the file."
          className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text hover:bg-accent-hover disabled:opacity-60"
      >
        {submitting ? "Submitting request…" : "Submit takedown / report"}
      </button>
    </form>
  );
}
