"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  FileCheck2,
  Flag,
  FolderPlus,
  XCircle,
} from "lucide-react";
import { EmptyState, ErrorState } from "@/components/ui/state-blocks";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Branch, Profile, ReportItem, Subject, UploadQueueItem } from "@/lib/types";

export function AdminWorkspace({
  branches: initialBranches,
  subjects: initialSubjects,
  initialUploads,
  initialReports,
  profile,
}: {
  branches: Branch[];
  subjects: Subject[];
  initialUploads: UploadQueueItem[];
  initialReports: ReportItem[];
  profile: Profile | null;
}) {
  const configured = isSupabaseConfigured();
  const isAdmin = !configured || profile?.role === "admin";

  const [branches, setBranches] = useState<Branch[]>(initialBranches);
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [uploads, setUploads] = useState<UploadQueueItem[]>(initialUploads);
  const [reports, setReports] = useState<ReportItem[]>(initialReports);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add branch form
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchCode, setNewBranchCode] = useState("");

  // Add subject form
  const [newSubjBranchId, setNewSubjBranchId] = useState(initialBranches[0]?.id ?? "");
  const [newSubjSem, setNewSubjSem] = useState(4);
  const [newSubjCode, setNewSubjCode] = useState("");
  const [newSubjName, setNewSubjName] = useState("");
  const [newSubjCredits, setNewSubjCredits] = useState(4);

  // Add syllabus version form
  const [versionSubjectId, setVersionSubjectId] = useState(initialSubjects[0]?.id ?? "");
  const [versionLabel, setVersionLabel] = useState("");

  useEffect(() => {
    if (configured) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem("clarity-preview-uploads");
        if (raw) {
          const localUploads = JSON.parse(raw) as UploadQueueItem[];
          setUploads((prev) => {
            const ids = new Set(prev.map((u) => u.id));
            return [...localUploads.filter((u) => !ids.has(u.id)), ...prev];
          });
        }
      } catch {
        // Ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, [configured]);

  if (configured && profile?.role !== "admin") {
    return (
      <EmptyState
        title="Admin access required"
        description="This panel is reserved for faculty and administrators managing branches, subjects, syllabus versions, upload approvals, and reports."
        nextStepLabel="Return to Home"
        nextStepHref="/home"
      />
    );
  }

  const pendingUploads = uploads.filter((u) => u.status === "pending");
  const openReports = reports.filter((r) => r.status === "open");
  const topDownloaded = [...subjects]
    .sort((a, b) => b.download_count - a.download_count)
    .slice(0, 5);
  const maxDownloads = Math.max(1, ...topDownloaded.map((s) => s.download_count));

  async function handleReviewUpload(item: UploadQueueItem, decision: "approved" | "rejected") {
    setError(null);
    setStatusMessage(null);

    const supabase = createBrowserSupabase();
    if (supabase && profile) {
      if (decision === "approved") {
        const { error: paperErr } = await supabase.from("papers").insert({
          subject_id: item.subject_id,
          title: item.title,
          year: item.year,
          exam_type: item.exam_type,
          marks: item.marks,
          file_url: item.file_url,
          source_credit: item.source_credit,
          uploaded_by: item.uploaded_by,
          status: "approved",
        });
        if (paperErr) {
          setError(paperErr.message);
          return;
        }
      }

      const { error: qErr } = await supabase
        .from("uploads_queue")
        .update({
          status: decision,
          reviewed_by: profile.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", item.id);

      if (qErr) {
        setError(qErr.message);
        return;
      }
    } else {
      try {
        const raw = localStorage.getItem("clarity-preview-uploads");
        if (raw) {
          const parsed = JSON.parse(raw) as UploadQueueItem[];
          const next = parsed.map((u) => (u.id === item.id ? { ...u, status: decision } : u));
          localStorage.setItem("clarity-preview-uploads", JSON.stringify(next));
        }
      } catch {
        // Ignore
      }
    }

    setUploads((prev) =>
      prev.map((u) => (u.id === item.id ? { ...u, status: decision } : u))
    );
    setStatusMessage(
      decision === "approved"
        ? `Approved "${item.title}" and published it to the subject.`
        : `Rejected "${item.title}".`
    );
  }

  async function handleResolveReport(reportId: string, status: "resolved" | "dismissed") {
    setError(null);
    const supabase = createBrowserSupabase();
    if (supabase && profile) {
      const { error: repErr } = await supabase
        .from("reports")
        .update({ status, resolved_by: profile.id })
        .eq("id", reportId);
      if (repErr) {
        setError(repErr.message);
        return;
      }
    }

    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
    setStatusMessage(`Report marked as ${status}.`);
  }

  async function handleCreateBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!newBranchName.trim() || !newBranchCode.trim()) return;
    setError(null);
    const slug = newBranchName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

    const created: Branch = {
      id: `branch-${Date.now()}`,
      college_id: branches[0]?.college_id ?? "11111111-1111-4111-8111-111111111111",
      name: newBranchName.trim(),
      code: newBranchCode.trim().toUpperCase(),
      slug,
      total_semesters: 8,
    };

    const supabase = createBrowserSupabase();
    if (supabase) {
      const { data, error: err } = await supabase
        .from("branches")
        .insert({
          college_id: created.college_id,
          name: created.name,
          code: created.code,
          slug: created.slug,
          total_semesters: 8,
        })
        .select("*")
        .single();
      if (err) {
        setError(err.message);
        return;
      }
      if (data) created.id = data.id;
    }

    setBranches((prev) => [...prev, created]);
    setNewBranchName("");
    setNewBranchCode("");
    setStatusMessage(`Added branch "${created.name}".`);
  }

  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubjCode.trim() || !newSubjName.trim()) return;
    setError(null);
    const slug = newSubjName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

    const created: Subject = {
      id: `subj-${Date.now()}`,
      branch_id: newSubjBranchId,
      semester: newSubjSem,
      code: newSubjCode.trim().toUpperCase(),
      name: newSubjName.trim(),
      slug,
      credits: newSubjCredits,
      description: null,
      marking_scheme: "30 Marks Mid-Sem + 70 Marks End-Sem",
      reference_books: [],
      download_count: 0,
    };

    const supabase = createBrowserSupabase();
    if (supabase) {
      const { data, error: err } = await supabase
        .from("subjects")
        .insert({
          branch_id: created.branch_id,
          semester: created.semester,
          code: created.code,
          name: created.name,
          slug: created.slug,
          credits: created.credits,
          marking_scheme: created.marking_scheme,
        })
        .select("*")
        .single();
      if (err) {
        setError(err.message);
        return;
      }
      if (data) created.id = data.id;
    }

    setSubjects((prev) => [...prev, created]);
    setNewSubjCode("");
    setNewSubjName("");
    setStatusMessage(`Added subject "${created.code} — ${created.name}".`);
  }

  async function handleCreateVersion(e: React.FormEvent) {
    e.preventDefault();
    if (!versionSubjectId || !versionLabel.trim()) return;
    setError(null);

    const supabase = createBrowserSupabase();
    if (supabase) {
      const { error: err } = await supabase.from("syllabus_versions").insert({
        subject_id: versionSubjectId,
        label: versionLabel.trim(),
        is_default: false,
      });
      if (err) {
        setError(err.message);
        return;
      }
    }

    setStatusMessage(`Added syllabus version "${versionLabel.trim()}".`);
    setVersionLabel("");
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Admin &amp; faculty desk
          </p>
          <h1 className="mt-1.5 font-heading text-3xl font-medium text-text sm:text-4xl">
            Moderation, curriculum, and usage stats
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            {configured && isAdmin
              ? "Signed in with admin privileges."
              : "Previewing admin workflows with sample moderation items."}
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-text"
        >
          {statusMessage}
        </div>
      )}

      {error && (
        <ErrorState
          title="Admin action failed"
          description={error}
          fixHint="Check your admin permissions and verify the entered values are unique."
        />
      )}

      {/* KPIs + Most downloaded subjects */}
      <section className="grid gap-6 lg:grid-cols-3" aria-label="Usage statistics">
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm">
            <p className="text-xs text-text-muted">Pending uploads</p>
            <p className="mt-1 font-heading text-3xl font-medium text-text">
              {pendingUploads.length}
            </p>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm">
            <p className="text-xs text-text-muted">Open reports</p>
            <p className="mt-1 font-heading text-3xl font-medium text-text">
              {openReports.length}
            </p>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm">
            <p className="text-xs text-text-muted">Active subjects</p>
            <p className="mt-1 font-heading text-3xl font-medium text-text">{subjects.length}</p>
          </div>
        </div>

        <article className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading text-xl font-medium text-text">
              <BarChart3 className="h-5 w-5 text-accent" aria-hidden="true" />
              Most downloaded subjects
            </h2>
          </div>

          <ul className="mt-5 space-y-3.5">
            {topDownloaded.map((subj) => {
              const pct = Math.round((subj.download_count / maxDownloads) * 100);
              return (
                <li key={subj.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-text">
                      {subj.code} — {subj.name}
                    </span>
                    <span className="font-mono text-text-muted">
                      {subj.download_count} downloads
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-tinted">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </article>
      </section>

      {/* Upload Review Queue */}
      <section aria-labelledby="queue-heading" className="space-y-4">
        <h2
          id="queue-heading"
          className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
        >
          <FileCheck2 className="h-5 w-5 text-accent" aria-hidden="true" />
          Upload review queue ({pendingUploads.length} pending)
        </h2>

        {pendingUploads.length === 0 ? (
          <EmptyState
            title="Review queue is clear"
            description="All contributor PDFs have been reviewed. New uploads submitted on the Upload page will appear here."
            nextStepLabel="Go to Upload page"
            nextStepHref="/upload"
          />
        ) : (
          <div className="space-y-3">
            {pendingUploads.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-warning-soft px-2.5 py-0.5 font-medium text-warning">
                      Pending review
                    </span>
                    <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono text-text">
                      {item.year} · {item.exam_type}
                    </span>
                    <span className="text-text-muted">{item.marks} marks</span>
                  </div>
                  <h3 className="mt-2 font-heading text-lg font-medium text-text">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {item.subject_name ?? "Subject"} · Credit:{" "}
                    {item.source_credit ?? "Contributor"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={item.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-text hover:bg-surface-tinted"
                  >
                    Inspect PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => handleReviewUpload(item, "approved")}
                    className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-text hover:bg-accent-hover"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewUpload(item, "rejected")}
                    className="inline-flex items-center gap-1 rounded-full border border-danger/40 bg-danger-soft px-3.5 py-1.5 text-xs font-medium text-danger"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Reports Queue */}
      <section aria-labelledby="reports-heading" className="space-y-4">
        <h2
          id="reports-heading"
          className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
        >
          <Flag className="h-5 w-5 text-accent" aria-hidden="true" />
          Wrong-file &amp; takedown reports ({openReports.length} open)
        </h2>

        {openReports.length === 0 ? (
          <EmptyState
            title="No open reports"
            description="Reports submitted from any paper card or the footer takedown link will show up here."
          />
        ) : (
          <div className="space-y-3">
            {openReports.map((rep) => (
              <article
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs font-medium text-danger">{rep.reason}</p>
                  <h3 className="mt-1 font-medium text-text">
                    {rep.paper_title ?? rep.subject_name ?? "Reported file"}
                  </h3>
                  {rep.details && <p className="mt-1 text-xs text-text-muted">{rep.details}</p>}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id, "resolved")}
                    className="rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-text"
                  >
                    Mark resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id, "dismissed")}
                    className="rounded-full border border-border px-4 py-1.5 text-xs font-medium text-text-muted"
                  >
                    Dismiss
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Curriculum Management */}
      <section aria-labelledby="curriculum-heading" className="space-y-5">
        <h2
          id="curriculum-heading"
          className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
        >
          <FolderPlus className="h-5 w-5 text-accent" aria-hidden="true" />
          Manage branches, subjects, and syllabus versions
        </h2>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Add Branch */}
          <form
            onSubmit={handleCreateBranch}
            className="space-y-3.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
          >
            <h3 className="font-heading text-lg font-medium text-text">Add branch</h3>
            <div>
              <label htmlFor="new-branch-name" className="block text-xs font-medium text-text-muted">
                Branch name
              </label>
              <input
                id="new-branch-name"
                type="text"
                required
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="AI & Data Science"
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <label htmlFor="new-branch-code" className="block text-xs font-medium text-text-muted">
                Branch code
              </label>
              <input
                id="new-branch-code"
                type="text"
                required
                value={newBranchCode}
                onChange={(e) => setNewBranchCode(e.target.value)}
                placeholder="AIDS"
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
            >
              Add branch
            </button>
          </form>

          {/* Add Subject */}
          <form
            onSubmit={handleCreateSubject}
            className="space-y-3.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
          >
            <h3 className="font-heading text-lg font-medium text-text">Add subject</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="new-subj-branch" className="block text-xs font-medium text-text-muted">
                  Branch
                </label>
                <select
                  id="new-subj-branch"
                  value={newSubjBranchId}
                  onChange={(e) => setNewSubjBranchId(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-2.5 py-2 text-xs text-text"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="new-subj-sem" className="block text-xs font-medium text-text-muted">
                  Semester
                </label>
                <select
                  id="new-subj-sem"
                  value={newSubjSem}
                  onChange={(e) => setNewSubjSem(Number(e.target.value))}
                  className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-2.5 py-2 text-xs text-text"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Sem {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label htmlFor="new-subj-code" className="block text-xs font-medium text-text-muted">
                  Code
                </label>
                <input
                  id="new-subj-code"
                  type="text"
                  required
                  value={newSubjCode}
                  onChange={(e) => setNewSubjCode(e.target.value)}
                  placeholder="CS404"
                  className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
                />
              </div>
              <div>
                <label htmlFor="new-subj-credits" className="block text-xs font-medium text-text-muted">
                  Credits
                </label>
                <input
                  id="new-subj-credits"
                  type="number"
                  min={1}
                  max={8}
                  value={newSubjCredits}
                  onChange={(e) => setNewSubjCredits(Number(e.target.value))}
                  className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-2.5 py-2 text-sm text-text"
                />
              </div>
            </div>
            <div>
              <label htmlFor="new-subj-name" className="block text-xs font-medium text-text-muted">
                Subject name
              </label>
              <input
                id="new-subj-name"
                type="text"
                required
                value={newSubjName}
                onChange={(e) => setNewSubjName(e.target.value)}
                placeholder="Microprocessors"
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
            >
              Add subject
            </button>
          </form>

          {/* Add Syllabus Version */}
          <form
            onSubmit={handleCreateVersion}
            className="space-y-3.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
          >
            <h3 className="font-heading text-lg font-medium text-text">Add syllabus version</h3>
            <div>
              <label htmlFor="ver-subj" className="block text-xs font-medium text-text-muted">
                Subject
              </label>
              <select
                id="ver-subj"
                value={versionSubjectId}
                onChange={(e) => setVersionSubjectId(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ver-label" className="block text-xs font-medium text-text-muted">
                Pattern label
              </label>
              <input
                id="ver-label"
                type="text"
                required
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="2026 Pattern"
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
            >
              Add syllabus version
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
