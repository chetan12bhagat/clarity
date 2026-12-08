"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Upload } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/ui/state-blocks";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Branch, ExamType, Profile, Subject, UploadQueueItem } from "@/lib/types";

export function UploadForm({
  branches,
  subjects,
  profile,
}: {
  branches: Branch[];
  subjects: Subject[];
  profile: Profile | null;
}) {
  const configured = isSupabaseConfigured();
  const canUploadLive =
    !configured || profile?.role === "contributor" || profile?.role === "admin";

  const [branchId, setBranchId] = useState(
    profile?.branch_id ?? branches[0]?.id ?? ""
  );
  const [semester, setSemester] = useState<number>(profile?.semester ?? 4);
  const filteredSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          (!branchId || s.branch_id === branchId) &&
          (!semester || s.semester === semester)
      ),
    [subjects, branchId, semester]
  );

  const [subjectId, setSubjectId] = useState(
    filteredSubjects[0]?.id ?? subjects[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [year, setYear] = useState<number>(2024);
  const [examType, setExamType] = useState<ExamType>("end-sem");
  const [marks, setMarks] = useState<number>(70);
  const [sourceCredit, setSourceCredit] = useState("Class Representative Archive");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadedTitle, setUploadedTitle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeSubjectId =
    filteredSubjects.some((s) => s.id === subjectId)
      ? subjectId
      : filteredSubjects[0]?.id ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setUploadedTitle(null);

    if (!activeSubjectId) {
      setError("Select a branch and semester that has a subject, or ask an admin to add the subject first.");
      return;
    }

    if (!file) {
      setError("Please attach a PDF file before uploading.");
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are accepted.");
      return;
    }

    setSubmitting(true);
    const chosenSubject = subjects.find((s) => s.id === activeSubjectId);
    const finalTitle =
      title.trim() ||
      `${chosenSubject?.name ?? "Question Paper"} — ${examType.toUpperCase()} ${year}`;

    const supabase = createBrowserSupabase();
    if (supabase && profile) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const storagePath = `pending/${profile.id}/${Date.now()}-${safeName}`;
      const { error: uploadErr } = await supabase.storage
        .from("study-pdfs")
        .upload(storagePath, file, { contentType: "application/pdf", upsert: false });

      if (uploadErr) {
        setError(uploadErr.message);
        setSubmitting(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("study-pdfs")
        .getPublicUrl(storagePath);

      const { error: queueErr } = await supabase.from("uploads_queue").insert({
        uploaded_by: profile.id,
        branch_id: branchId,
        semester,
        subject_id: activeSubjectId,
        title: finalTitle,
        year,
        exam_type: examType,
        marks,
        source_credit: sourceCredit.trim() || null,
        file_url: urlData.publicUrl,
        notes: notes.trim() || null,
        status: "pending",
      });

      if (queueErr) {
        setError(queueErr.message);
        setSubmitting(false);
        return;
      }
    } else {
      // Preview queue entry for unconfigured local demo
      try {
        const existingRaw = localStorage.getItem("clarity-preview-uploads");
        const existing: UploadQueueItem[] = existingRaw ? JSON.parse(existingRaw) : [];
        const branch = branches.find((b) => b.id === branchId);
        existing.unshift({
          id: `preview-upload-${Date.now()}`,
          uploaded_by: "preview-contributor",
          branch_id: branchId,
          semester,
          subject_id: activeSubjectId,
          title: finalTitle,
          year,
          exam_type: examType,
          marks,
          unit_ids: [],
          source_credit: sourceCredit.trim() || null,
          file_url: "/api/sample-pdf/os-2024-end-sem",
          notes: notes.trim() || null,
          status: "pending",
          review_note: null,
          created_at: new Date().toISOString(),
          subject_name: chosenSubject?.name,
          branch_name: branch?.name,
        });
        localStorage.setItem("clarity-preview-uploads", JSON.stringify(existing));
      } catch {
        // Ignore storage errors
      }
    }

    setSubmitting(false);
    setUploadedTitle(finalTitle);
    setTitle("");
    setNotes("");
    setFile(null);
  }

  if (configured && !profile) {
    return (
      <EmptyState
        title="Sign in as a contributor to upload papers"
        description="Class representatives and approved contributors can upload question papers into the review queue."
        nextStepLabel="Sign in"
        nextStepHref="/login"
      />
    );
  }

  if (!canUploadLive) {
    return (
      <EmptyState
        title="Contributor access required"
        description="Your current account role is student. Ask your faculty coordinator or admin to promote your profile to contributor so you can submit verified PDFs."
        nextStepLabel="Browse approved papers"
        nextStepHref="/browse"
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Contributor upload
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-medium text-text sm:text-4xl">
          Upload a paper for review
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Every uploaded PDF goes into the moderation queue so faculty or admins can verify the
          subject code, year, and scan quality before publishing.
        </p>
      </div>

      {uploadedTitle && (
        <div
          role="status"
          className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent-soft p-5"
        >
          <div className="flex items-start gap-3">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p className="font-medium text-text">Paper uploaded</p>
              <p className="mt-1 text-sm text-text-muted">
                &ldquo;{uploadedTitle}&rdquo; is now in the admin review queue.
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
                <Link href="/admin" className="text-accent underline">
                  View review queue
                </Link>
                <Link href="/browse" className="text-text-muted hover:text-text">
                  Back to browse
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not upload paper"
          description={error}
          fixHint="Ensure your file is a valid PDF under 20 MB and all required fields are selected."
        />
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm sm:p-8"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="upload-branch" className="block text-sm font-medium text-text">
              Branch
            </label>
            <select
              id="upload-branch"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="upload-semester" className="block text-sm font-medium text-text">
              Semester
            </label>
            <select
              id="upload-semester"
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

        <div>
          <label htmlFor="upload-subject" className="block text-sm font-medium text-text">
            Subject
          </label>
          <select
            id="upload-subject"
            value={activeSubjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
          >
            {filteredSubjects.length === 0 ? (
              <option value="">No subjects seeded for this branch &amp; semester</option>
            ) : (
              filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="upload-title" className="block text-sm font-medium text-text">
            Paper title (optional)
          </label>
          <input
            id="upload-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Operating Systems — End-Sem May 2024"
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="upload-year" className="block text-sm font-medium text-text">
              Exam year
            </label>
            <input
              id="upload-year"
              type="number"
              min={2010}
              max={2035}
              required
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>

          <div>
            <label htmlFor="upload-exam-type" className="block text-sm font-medium text-text">
              Exam type
            </label>
            <select
              id="upload-exam-type"
              value={examType}
              onChange={(e) => setExamType(e.target.value as ExamType)}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            >
              <option value="end-sem">End-Sem</option>
              <option value="mid-sem">Mid-Sem</option>
              <option value="re-exam">Re-Exam</option>
            </select>
          </div>

          <div>
            <label htmlFor="upload-marks" className="block text-sm font-medium text-text">
              Total marks
            </label>
            <input
              id="upload-marks"
              type="number"
              min={10}
              max={150}
              required
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
            />
          </div>
        </div>

        <div>
          <label htmlFor="upload-credit" className="block text-sm font-medium text-text">
            Source attribution / contributor credit
          </label>
          <input
            id="upload-credit"
            type="text"
            value={sourceCredit}
            onChange={(e) => setSourceCredit(e.target.value)}
            placeholder="University Exam Cell Archive or your CR name"
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2.5 text-sm text-text"
          />
        </div>

        <div>
          <label htmlFor="upload-pdf" className="block text-sm font-medium text-text">
            Attach PDF
          </label>
          <input
            id="upload-pdf"
            type="file"
            accept="application/pdf,.pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1.5 block w-full rounded-[var(--radius-md)] border border-dashed border-border-strong bg-surface-tinted px-3.5 py-3 text-sm text-text file:mr-4 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-1.5 file:text-xs file:font-medium file:text-accent-text"
          />
        </div>

        <div>
          <label htmlFor="upload-notes" className="block text-sm font-medium text-text">
            Notes for reviewer (optional)
          </label>
          <textarea
            id="upload-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Covers Units 1-5 cleanly, scanned from official booklet."
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Uploading paper…" : "Upload paper"}
        </button>
      </form>
    </div>
  );
}
