"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/components/preferences-provider";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { Branch } from "@/lib/types";
import { ErrorState } from "@/components/ui/state-blocks";

export function OnboardingForm({
  branches,
  initialBranchId,
  initialYear,
  initialSemester,
  initialExamDate,
  initialExamLabel,
}: {
  branches: Branch[];
  initialBranchId?: string | null;
  initialYear?: number | null;
  initialSemester?: number | null;
  initialExamDate?: string | null;
  initialExamLabel?: string | null;
}) {
  const router = useRouter();
  const { studyState, updateStudyState } = usePreferences();

  const [branchId, setBranchId] = useState(
    initialBranchId ?? studyState.branchId ?? branches[0]?.id ?? ""
  );
  const [year, setYear] = useState(initialYear ?? studyState.year ?? 2);
  const [semester, setSemester] = useState(initialSemester ?? studyState.semester ?? 4);
  const [examDate, setExamDate] = useState(initialExamDate ?? studyState.examDate ?? "2026-12-22");
  const [examLabel, setExamLabel] = useState(
    initialExamLabel ?? studyState.examLabel ?? "End-Semester Exams"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    updateStudyState((prev) => ({
      ...prev,
      branchId,
      year,
      semester,
      examDate,
      examLabel,
      onboarded: true,
    }));

    const supabase = createBrowserSupabase();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { error: updateErr } = await supabase
          .from("profiles")
          .update({
            branch_id: branchId,
            year,
            semester,
            exam_date: examDate || null,
            exam_label: examLabel || null,
          })
          .eq("id", user.id);

        if (updateErr) {
          setError(updateErr.message);
          setSaving(false);
          return;
        }
      }
    }

    router.push("/home");
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-lg rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">Study preferences</p>
      <h1 className="mt-2 font-heading text-3xl font-medium text-text">
        Tell us what you&apos;re studying
      </h1>
      <p className="mt-2 text-sm text-text-muted">
        Clarity remembers your branch and semester so Home opens directly on your subjects. You can
        change this anytime.
      </p>

      {error && (
        <div className="mt-4">
          <ErrorState
            title="Could not save preferences"
            description={error}
            fixHint="Verify your connection and submit the form again."
          />
        </div>
      )}

      <form onSubmit={handleSave} className="mt-6 space-y-5">
        <div>
          <label htmlFor="branch-select" className="block text-sm font-medium text-text">
            Engineering branch
          </label>
          <select
            id="branch-select"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name} ({branch.code})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="year-select" className="block text-sm font-medium text-text">
              Academic year
            </label>
            <select
              id="year-select"
              value={year}
              onChange={(e) => {
                const nextYear = Number(e.target.value);
                setYear(nextYear);
                setSemester(nextYear * 2);
              }}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            >
              <option value={1}>First Year (FE)</option>
              <option value={2}>Second Year (SE)</option>
              <option value={3}>Third Year (TE)</option>
              <option value={4}>Final Year (BE)</option>
            </select>
          </div>

          <div>
            <label htmlFor="semester-select" className="block text-sm font-medium text-text">
              Semester
            </label>
            <select
              id="semester-select"
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exam-label" className="block text-sm font-medium text-text">
              Next exam milestone
            </label>
            <input
              id="exam-label"
              type="text"
              value={examLabel}
              onChange={(e) => setExamLabel(e.target.value)}
              placeholder="End-Semester Exams"
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>
          <div>
            <label htmlFor="exam-date" className="block text-sm font-medium text-text">
              Target exam date
            </label>
            <input
              id="exam-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-accent px-5 py-3 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {saving ? "Saving preferences…" : "Save preferences and continue"}
        </button>
      </form>
    </div>
  );
}
