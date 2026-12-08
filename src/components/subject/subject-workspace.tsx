"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Flag,
  FlaskConical,
  Layers,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";
import { usePreferences } from "@/components/preferences-provider";
import { CodeWorkspace } from "@/components/playground/code-workspace";
import { EmptyState, ErrorState } from "@/components/ui/state-blocks";
import type { SubjectDetailPayload } from "@/lib/data/study-repository";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { ExamType, Paper } from "@/lib/types";

type TabId = "papers" | "syllabus" | "practicals";

export function SubjectWorkspace({
  data,
  initialCompletedUnitIds = [],
  initialBookmarkedPaperIds = [],
  initialBookmarkedTopicIds = [],
}: {
  data: SubjectDetailPayload;
  initialCompletedUnitIds?: string[];
  initialBookmarkedPaperIds?: string[];
  initialBookmarkedTopicIds?: string[];
}) {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabId | null) ?? "papers";

  const { lowData, studyState, updateStudyState, recordRecentView } = usePreferences();

  const [activeTab, setActiveTab] = useState<TabId>(
    initialTab === "syllabus" || initialTab === "practicals" ? initialTab : "papers"
  );

  // Papers tab state
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [examFilter, setExamFilter] = useState<ExamType | "all">("all");
  const [marksFilter, setMarksFilter] = useState<string>("all");
  const [previewPaper, setPreviewPaper] = useState<Paper | null>(null);
  const [offlineStatusMsg, setOfflineStatusMsg] = useState<string | null>(null);

  // Syllabus tab state
  const defaultVersion =
    data.versions.find((v) => v.is_default) ?? data.versions[0] ?? null;
  const [selectedVersionId, setSelectedVersionId] = useState<string>(
    defaultVersion?.id ?? ""
  );

  // Report wrong file dialog
  const reportDialogRef = useRef<HTMLDialogElement>(null);
  const [reportPaper, setReportPaper] = useState<Paper | null>(null);
  const [reportReason, setReportReason] = useState("Wrong subject or semester");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Merge server-loaded progress/bookmarks into local state once if present
  useEffect(() => {
    recordRecentView({
      item_type: "subject",
      label: `${data.subject.name} (${data.subject.code})`,
      href: `/subjects/${data.subject.slug}`,
    });

    if (
      initialCompletedUnitIds.length > 0 ||
      initialBookmarkedPaperIds.length > 0 ||
      initialBookmarkedTopicIds.length > 0
    ) {
      updateStudyState((prev) => ({
        ...prev,
        completedUnitIds: Array.from(
          new Set([...prev.completedUnitIds, ...initialCompletedUnitIds])
        ),
        bookmarkPaperIds: Array.from(
          new Set([...prev.bookmarkPaperIds, ...initialBookmarkedPaperIds])
        ),
        bookmarkTopicIds: Array.from(
          new Set([...prev.bookmarkTopicIds, ...initialBookmarkedTopicIds])
        ),
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.subject.id]);

  const years = useMemo(
    () => Array.from(new Set(data.papers.map((p) => p.year))).sort((a, b) => b - a),
    [data.papers]
  );

  const marksOptions = useMemo(
    () => Array.from(new Set(data.papers.map((p) => p.marks))).sort((a, b) => a - b),
    [data.papers]
  );

  const filteredPapers = useMemo(() => {
    return data.papers.filter((p) => {
      if (yearFilter !== "all" && p.year !== Number(yearFilter)) return false;
      if (examFilter !== "all" && p.exam_type !== examFilter) return false;
      if (marksFilter !== "all" && p.marks !== Number(marksFilter)) return false;
      return true;
    });
  }, [data.papers, yearFilter, examFilter, marksFilter]);

  const activeUnits = useMemo(
    () => data.unitsByVersion[selectedVersionId] ?? [],
    [data.unitsByVersion, selectedVersionId]
  );

  const completedInVersion = useMemo(
    () => activeUnits.filter((u) => studyState.completedUnitIds.includes(u.id)).length,
    [activeUnits, studyState.completedUnitIds]
  );

  const progressPct =
    activeUnits.length > 0 ? Math.round((completedInVersion / activeUnits.length) * 100) : 0;

  async function togglePaperBookmark(paperId: string) {
    const isBookmarked = studyState.bookmarkPaperIds.includes(paperId);
    updateStudyState((prev) => ({
      ...prev,
      bookmarkPaperIds: isBookmarked
        ? prev.bookmarkPaperIds.filter((id) => id !== paperId)
        : [...prev.bookmarkPaperIds, paperId],
    }));

    const supabase = createBrowserSupabase();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (isBookmarked) {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("paper_id", paperId);
    } else {
      await supabase.from("bookmarks").insert({
        user_id: user.id,
        item_type: "paper",
        paper_id: paperId,
        subject_id: data.subject.id,
      });
    }
  }

  async function toggleTopicBookmark(topicId: string) {
    const isBookmarked = studyState.bookmarkTopicIds.includes(topicId);
    updateStudyState((prev) => ({
      ...prev,
      bookmarkTopicIds: isBookmarked
        ? prev.bookmarkTopicIds.filter((id) => id !== topicId)
        : [...prev.bookmarkTopicIds, topicId],
    }));

    const supabase = createBrowserSupabase();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (isBookmarked) {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("topic_id", topicId);
    } else {
      await supabase.from("bookmarks").insert({
        user_id: user.id,
        item_type: "topic",
        topic_id: topicId,
        subject_id: data.subject.id,
      });
    }
  }

  async function toggleUnitProgress(unitId: string) {
    const currentlyDone = studyState.completedUnitIds.includes(unitId);
    const nextDone = !currentlyDone;
    updateStudyState((prev) => ({
      ...prev,
      completedUnitIds: nextDone
        ? [...prev.completedUnitIds, unitId]
        : prev.completedUnitIds.filter((id) => id !== unitId),
    }));

    const supabase = createBrowserSupabase();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("progress").upsert(
      {
        user_id: user.id,
        unit_id: unitId,
        done: nextDone,
      },
      { onConflict: "user_id,unit_id" }
    );
  }

  async function handleSaveOffline(paper: Paper) {
    setOfflineStatusMsg(null);
    try {
      if ("caches" in window) {
        const cache = await caches.open("clarity-offline-pdfs-v1");
        const response = await fetch(paper.file_url);
        if (response.ok) {
          await cache.put(paper.file_url, response.clone());
        }
      }
      updateStudyState((prev) => ({
        ...prev,
        offlinePdfUrls: Array.from(new Set([...prev.offlinePdfUrls, paper.file_url])),
      }));
      setOfflineStatusMsg(`"${paper.title}" saved for offline revision.`);
    } catch {
      setOfflineStatusMsg("Could not cache this PDF offline. Check your connection and try again.");
    }
  }

  async function handleDownloadPaper(paper: Paper) {
    const supabase = createBrowserSupabase();
    if (supabase) {
      supabase.rpc("increment_paper_download", { target_paper_id: paper.id }).then(() => {});
    }
    await handleSaveOffline(paper);
  }

  function openReportDialog(paper: Paper) {
    setReportPaper(paper);
    setReportSubmitted(false);
    setReportError(null);
    setReportDetails("");
    reportDialogRef.current?.showModal();
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReportSubmitting(true);
    setReportError(null);

    const supabase = createBrowserSupabase();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase.from("reports").insert({
        reporter_id: user?.id ?? null,
        paper_id: reportPaper?.id ?? null,
        subject_name: data.subject.name,
        reason: reportReason,
        details: reportDetails.trim() || null,
        status: "open",
      });
      if (error) {
        setReportError(error.message);
        setReportSubmitting(false);
        return;
      }
    }

    setReportSubmitting(false);
    setReportSubmitted(true);
  }

  return (
    <div className="space-y-8">
      {/* Subject Header */}
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <Link href="/browse" className="hover:text-accent">
            {data.subject.branch?.name ?? "Engineering"}
          </Link>
          <span aria-hidden="true">/</span>
          <span>Semester {data.subject.semester}</span>
          <span aria-hidden="true">/</span>
          <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono font-medium text-text">
            {data.subject.code}
          </span>
        </div>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-heading text-3xl font-medium text-text sm:text-4xl">
              {data.subject.name}
            </h1>
            {data.subject.description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                {data.subject.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-medium text-text-muted">
            <span className="rounded-full border border-border bg-surface-tinted px-3 py-1">
              {data.subject.credits} Credits
            </span>
            <span className="rounded-full border border-border bg-surface-tinted px-3 py-1">
              {data.papers.length} Papers
            </span>
            <span className="rounded-full border border-border bg-surface-tinted px-3 py-1">
              {data.practicals.length} Practicals
            </span>
          </div>
        </div>

        {/* Accessible Tabs */}
        <div
          role="tablist"
          aria-label="Subject sections"
          className="mt-6 flex flex-wrap gap-2 border-t border-border pt-5"
        >
          {(
            [
              { id: "papers", label: "Papers", icon: FileText, count: data.papers.length },
              { id: "syllabus", label: "Syllabus", icon: Layers, count: activeUnits.length },
              { id: "practicals", label: "Practicals", icon: FlaskConical, count: data.practicals.length },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  selected
                    ? "bg-accent text-accent-text"
                    : "border border-border bg-surface-tinted text-text-muted hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    selected ? "bg-surface/20 text-accent-text" : "bg-surface text-text-muted"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PAPERS */}
      {activeTab === "papers" && (
        <section
          role="tabpanel"
          id="panel-papers"
          aria-labelledby="tab-papers"
          className="space-y-6"
        >
          {/* Most repeated topics view */}
          {data.repeatedTopics.length > 0 && (
            <div className="rounded-[var(--radius-lg)] border border-border bg-accent-soft/65 p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Most repeated topics (from unit-tagged papers)
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.repeatedTopics.map((item) => (
                  <div
                    key={`${item.unit_id}-${item.topic_id ?? "u"}`}
                    className="rounded-[var(--radius-md)] border border-border bg-surface p-4"
                  >
                    <p className="text-xs font-mono text-accent">
                      Unit {item.unit_number} · {item.paper_appearances}{" "}
                      {item.paper_appearances === 1 ? "paper" : "papers"}
                    </p>
                    <p className="mt-1 text-sm font-medium text-text">{item.topic_title}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {item.total_questions} tagged exam questions
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="grid gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm sm:grid-cols-3">
            <div>
              <label htmlFor="filter-year" className="block text-xs font-medium text-text-muted">
                Year
              </label>
              <select
                id="filter-year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              >
                <option value="all">All years</option>
                {years.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-exam" className="block text-xs font-medium text-text-muted">
                Exam type
              </label>
              <select
                id="filter-exam"
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value as ExamType | "all")}
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              >
                <option value="all">All exam types</option>
                <option value="end-sem">End-Sem</option>
                <option value="mid-sem">Mid-Sem</option>
                <option value="re-exam">Re-Exam</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-marks" className="block text-xs font-medium text-text-muted">
                Marks
              </label>
              <select
                id="filter-marks"
                value={marksFilter}
                onChange={(e) => setMarksFilter(e.target.value)}
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
              >
                <option value="all">All marks</option>
                {marksOptions.map((m) => (
                  <option key={m} value={m}>
                    {m} marks
                  </option>
                ))}
              </select>
            </div>
          </div>

          {offlineStatusMsg && (
            <div
              role="status"
              className="rounded-[var(--radius-md)] border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-text"
            >
              {offlineStatusMsg}
            </div>
          )}

          {/* Paper Cards */}
          {filteredPapers.length === 0 ? (
            <EmptyState
              title="No papers match these filters"
              description="Clear one of your year, exam type, or marks filters to view all approved papers for this subject."
              nextStepLabel="Clear paper filters"
              onAction={() => {
                setYearFilter("all");
                setExamFilter("all");
                setMarksFilter("all");
              }}
            />
          ) : (
            <div className="space-y-4">
              {filteredPapers.map((paper) => {
                const isBookmarked = studyState.bookmarkPaperIds.includes(paper.id);
                const isOfflineSaved = studyState.offlinePdfUrls.includes(paper.file_url);
                return (
                  <article
                    key={paper.id}
                    className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium uppercase text-accent">
                            {paper.exam_type}
                          </span>
                          <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono text-text">
                            {paper.year}
                          </span>
                          <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 text-text-muted">
                            {paper.marks} marks
                          </span>
                          {isOfflineSaved && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 font-medium text-success">
                              <WifiOff className="h-3 w-3" aria-hidden="true" />
                              Saved offline
                            </span>
                          )}
                        </div>
                        <h2 className="mt-2 font-heading text-xl font-medium text-text">
                          {paper.title}
                        </h2>
                        <p className="mt-1 text-xs text-text-muted">
                          Source: {paper.source_credit ?? "Verified Student & Faculty Archive"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/papers/${paper.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Full paper
                        </Link>

                        <button
                          type="button"
                          onClick={() => {
                            setPreviewPaper(previewPaper?.id === paper.id ? null : paper);
                            recordRecentView({
                              item_type: "paper",
                              label: paper.title,
                              href: `/subjects/${data.subject.slug}?tab=papers`,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-tinted px-3.5 py-2 text-xs font-medium text-text hover:border-border-strong"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {previewPaper?.id === paper.id ? "Close viewer" : "PDF"}
                        </button>

                        <a
                          href={`${paper.file_url}?download=1`}
                          download
                          onClick={() => handleDownloadPaper(paper)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-tinted px-3.5 py-2 text-xs font-medium text-text hover:border-border-strong"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download
                        </a>

                        <button
                          type="button"
                          onClick={() => togglePaperBookmark(paper.id)}
                          aria-pressed={isBookmarked}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                            isBookmarked
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-border bg-surface text-text-muted hover:text-text"
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          {isBookmarked ? "Bookmark saved" : "Save bookmark"}
                        </button>

                        <button
                          type="button"
                          onClick={() => openReportDialog(paper)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-text-muted hover:border-danger/40 hover:text-danger"
                        >
                          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                          Report wrong file
                        </button>
                      </div>
                    </div>

                    {previewPaper?.id === paper.id && (
                      <div className="mt-5 border-t border-border pt-5">
                        {lowData ? (
                          <div className="rounded-[var(--radius-md)] border border-border bg-surface-tinted p-5 text-sm text-text-muted">
                            <p className="font-medium text-text">
                              Low-data mode is active — inline PDF viewer paused to save bandwidth.
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <a
                                href={paper.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-text"
                              >
                                Open PDF in new tab
                              </a>
                              <button
                                type="button"
                                onClick={() => handleSaveOffline(paper)}
                                className="rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-medium text-text"
                              >
                                Cache for offline
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface-tinted">
                            <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-text-muted">
                              <span>In-app PDF Viewer · {paper.title}</span>
                              <button
                                type="button"
                                onClick={() => handleSaveOffline(paper)}
                                className="font-medium text-accent hover:underline"
                              >
                                {isOfflineSaved ? "Saved offline" : "Save for offline"}
                              </button>
                            </div>
                            <iframe
                              title={paper.title}
                              src={paper.file_url}
                              className="h-[28rem] w-full bg-surface"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: SYLLABUS */}
      {activeTab === "syllabus" && (
        <section
          role="tabpanel"
          id="panel-syllabus"
          aria-labelledby="tab-syllabus"
          className="space-y-6"
        >
          {/* Version selector & Progress Bar */}
          <div className="grid gap-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm md:grid-cols-2">
            <div>
              <label htmlFor="syllabus-version" className="block text-xs font-medium text-text-muted">
                Syllabus pattern version
              </label>
              <select
                id="syllabus-version"
                value={selectedVersionId}
                onChange={(e) => setSelectedVersionId(e.target.value)}
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
              >
                {data.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-text-muted">
                Source:{" "}
                {data.versions.find((v) => v.id === selectedVersionId)?.source_credit ??
                  "University Board of Studies"}
              </p>
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-text">Unit revision progress</span>
                <span className="text-accent">
                  {completedInVersion} of {activeUnits.length} units ({progressPct}%)
                </span>
              </div>
              <progress
                max={100}
                value={progressPct}
                aria-label="Syllabus unit completion progress"
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-surface-tinted accent-accent"
              />
              <p className="mt-1.5 text-xs text-text-muted">
                Check off units as you finish revising them—saved to your profile.
              </p>
            </div>
          </div>

          {/* Marking scheme & Reference books */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface-tinted p-5">
              <h2 className="font-heading text-lg font-medium text-text">
                Credits &amp; marking scheme
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                {data.subject.credits} Credits ·{" "}
                {data.subject.marking_scheme ?? "30 Marks Mid-Sem + 70 Marks End-Sem"}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface-tinted p-5">
              <h2 className="font-heading text-lg font-medium text-text">Reference books</h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-text-muted">
                {(data.subject.reference_books ?? []).map((book) => (
                  <li key={book}>{book}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Units checklist */}
          {activeUnits.length === 0 ? (
            <EmptyState
              title="No units published for this pattern yet"
              description="Try switching to another syllabus pattern or ask your faculty coordinator to add units."
            />
          ) : (
            <div className="space-y-4">
              {activeUnits.map((unit) => {
                const done = studyState.completedUnitIds.includes(unit.id);
                return (
                  <article
                    key={unit.id}
                    className={`rounded-[var(--radius-lg)] border p-5 transition-colors ${
                      done
                        ? "border-accent/40 bg-accent-soft/40"
                        : "border-border bg-surface shadow-clarity-sm"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <input
                        id={`unit-check-${unit.id}`}
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleUnitProgress(unit.id)}
                        className="mt-1 h-4 w-4 rounded border-border-strong"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={`unit-check-${unit.id}`}
                            className="cursor-pointer font-heading text-xl font-medium text-text"
                          >
                            Unit {unit.unit_number}: {unit.title}
                          </label>
                          <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 text-xs text-text-muted">
                            {unit.hours} hrs
                          </span>
                        </div>
                        {unit.description && (
                          <p className="mt-1 text-sm text-text-muted">{unit.description}</p>
                        )}

                        {unit.topics && unit.topics.length > 0 && (
                          <ul className="mt-4 space-y-2.5 border-t border-border pt-3">
                            {unit.topics.map((topic) => {
                              const topicSaved = studyState.bookmarkTopicIds.includes(topic.id);
                              return (
                                <li
                                  key={topic.id}
                                  className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] bg-surface p-3.5 sm:flex-row sm:items-center"
                                >
                                  <div>
                                    <p className="text-sm font-medium text-text">{topic.title}</p>
                                    {topic.subtopics.length > 0 && (
                                      <p className="mt-0.5 text-xs text-text-muted">
                                        {topic.subtopics.join(" · ")}
                                      </p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => toggleTopicBookmark(topic.id)}
                                    aria-pressed={topicSaved}
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                                      topicSaved
                                        ? "border-accent bg-accent-soft text-accent"
                                        : "border-border text-text-muted hover:text-text"
                                    }`}
                                  >
                                    <Bookmark className="h-3 w-3" aria-hidden="true" />
                                    {topicSaved ? "Topic saved" : "Save topic"}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PRACTICALS */}
      {activeTab === "practicals" && (
        <section
          role="tabpanel"
          id="panel-practicals"
          aria-labelledby="tab-practicals"
          className="space-y-6"
        >
          <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-border bg-surface-tinted p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-xl font-medium text-text">
                Lab manual template &amp; viva bank
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                Download a clean lab write-up template or review viva questions for each
                experiment.
              </p>
            </div>
            <a
              href={`${
                data.practicals[0]?.lab_manual_url ?? "/api/sample-pdf/os-lab-manual-template"
              }?download=1`}
              download
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-medium text-accent-text hover:bg-accent-hover"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download lab manual template
            </a>
          </div>

          {data.practicals.length === 0 ? (
            <EmptyState
              title="No practical experiments added yet"
              description="Lab manuals and viva questions for this subject have not been published yet."
              nextStepLabel="Browse other subjects"
              nextStepHref="/browse"
            />
          ) : (
            <div className="space-y-5">
              {data.practicals.map((prac) => (
                <article
                  key={prac.id}
                  className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent-soft px-3 py-0.5 font-mono text-xs font-medium text-accent">
                      Experiment {prac.experiment_number}
                    </span>
                    {prac.source_credit && (
                      <span className="text-xs text-text-subtle">{prac.source_credit}</span>
                    )}
                  </div>
                  <h3 className="mt-2.5 font-heading text-2xl font-medium text-text">
                    {prac.title}
                  </h3>

                  <dl className="mt-4 space-y-3 text-sm">
                    <div>
                      <dt className="font-semibold text-text">Aim</dt>
                      <dd className="mt-0.5 text-text-muted">{prac.aim}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-text">Theory</dt>
                      <dd className="mt-0.5 text-text-muted">{prac.theory}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-text">Procedure</dt>
                      <dd className="mt-0.5 whitespace-pre-line text-text-muted">
                        {prac.procedure}
                      </dd>
                    </div>
                  </dl>

                  {prac.sample_code && (
                    <div className="mt-5 space-y-3 border-t border-border pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                          Try it — Interactive Code Runner
                        </p>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-text">
                          <input
                            type="checkbox"
                            checked={studyState.completedUnitIds.includes(prac.id)}
                            onChange={() => toggleUnitProgress(prac.id)}
                            className="h-4 w-4 rounded border-border-strong"
                          />
                          Mark practical as done
                        </label>
                      </div>
                      <CodeWorkspace
                        compact
                        practicalId={prac.id}
                        initialTitle={prac.title}
                        initialLanguage={prac.sample_language ?? "c"}
                        initialCode={prac.sample_code}
                        initialStdin={prac.sample_stdin ?? ""}
                        expectedOutput={prac.expected_output}
                      />
                    </div>
                  )}

                  {prac.diagram_note && (
                    <div className="mt-3 rounded-[var(--radius-md)] border border-border bg-accent-soft/50 px-4 py-2.5 font-mono text-xs text-text">
                      {prac.diagram_note}
                    </div>
                  )}

                  {prac.viva_questions && prac.viva_questions.length > 0 && (
                    <div className="mt-5 border-t border-border pt-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Viva question bank
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {prac.viva_questions.map((vq) => (
                          <details
                            key={vq.id}
                            className="clarity-faq group rounded-[var(--radius-md)] border border-border bg-surface-tinted px-4 py-3"
                          >
                            <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium text-text">
                              <span>{vq.question}</span>
                              <ChevronDown
                                className="h-4 w-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                                aria-hidden="true"
                              />
                            </summary>
                            <p className="mt-2 border-t border-border pt-2 text-sm text-text-muted">
                              {vq.answer}
                            </p>
                          </details>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Native <dialog> for Report wrong file */}
      <dialog
        ref={reportDialogRef}
        aria-labelledby="report-dialog-title"
        className="clarity-dialog"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="report-dialog-title" className="font-heading text-xl font-medium text-text">
                Report wrong file
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                {reportPaper ? reportPaper.title : data.subject.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => reportDialogRef.current?.close()}
              aria-label="Close report dialog"
              className="rounded-full p-1.5 text-text-muted hover:bg-surface-tinted hover:text-text"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {reportSubmitted ? (
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] bg-success-soft p-4 text-sm text-text">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <div>
                  <p className="font-medium">Report submitted</p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Thank you. An admin or faculty reviewer will check this file shortly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => reportDialogRef.current?.close()}
                className="w-full rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-text"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="mt-5 space-y-4">
              {reportError && (
                <ErrorState
                  title="Could not submit report"
                  description={reportError}
                  fixHint="Please try submitting again or use the takedown contact in the footer."
                />
              )}

              <div>
                <label htmlFor="report-reason" className="block text-sm font-medium text-text">
                  What is wrong with this file?
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
                >
                  <option>Wrong subject or semester</option>
                  <option>Missing pages or unreadable scan</option>
                  <option>Incorrect year or exam type label</option>
                  <option>Copyright / takedown request</option>
                </select>
              </div>

              <div>
                <label htmlFor="report-details" className="block text-sm font-medium text-text">
                  Additional details (optional)
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="For example: Page 2 is cropped or this belongs to 2019 pattern."
                  className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-sm text-text"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => reportDialogRef.current?.close()}
                  className="rounded-full border border-border px-4 py-2 text-xs font-medium text-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="rounded-full bg-accent px-5 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover disabled:opacity-60"
                >
                  {reportSubmitting ? "Submitting…" : "Submit report"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
