"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  Flag,
  Play,
  Printer,
  Square,
} from "lucide-react";
import { usePreferences } from "@/components/preferences-provider";
import type { FullPaperPayload, PaperQuestion } from "@/lib/types";

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const ROMAN_SEMESTER: Record<number, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
};

export function FullPaperViewer({ data }: { data: FullPaperPayload }) {
  const { studyState, updateStudyState } = usePreferences();

  const [showMetadata, setShowMetadata] = useState(true);
  const [showModelAnswers, setShowModelAnswers] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState((data.paper.duration_minutes ?? 150) * 60);
  const [practiceNotes, setPracticeNotes] = useState<Record<string, string>>({});
  const [practiceFinished, setPracticeFinished] = useState(false);
  const [selfScores, setSelfScores] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  });

  const isBookmarked = studyState.bookmarkPaperIds.includes(data.paper.id);

  useEffect(() => {
    if (!practiceMode || practiceFinished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [practiceMode, practiceFinished]);

  const pairs = useMemo(() => {
    return [1, 2, 3, 4].map((pairGroup) => {
      const qA = pairGroup * 2 - 1;
      const qB = pairGroup * 2;
      const groupA = data.questions
        .filter((q) => q.pair_group === pairGroup && q.q_number === qA)
        .sort((a, b) => a.sub_part.localeCompare(b.sub_part));
      const groupB = data.questions
        .filter((q) => q.pair_group === pairGroup && q.q_number === qB)
        .sort((a, b) => a.sub_part.localeCompare(b.sub_part));
      const unitNumber = groupA[0]?.unit_number ?? pairGroup;
      const unitTitle = groupA[0]?.unit_title ?? `Unit ${pairGroup}`;
      const pairMarks = groupA.reduce((acc, q) => acc + q.marks, 0);
      return { pairGroup, qA, qB, groupA, groupB, unitNumber, unitTitle, pairMarks };
    });
  }, [data.questions]);

  const totalSelfScore = Object.values(selfScores).reduce((a, b) => a + b, 0);

  function toggleBookmark() {
    updateStudyState((prev) => ({
      ...prev,
      bookmarkPaperIds: isBookmarked
        ? prev.bookmarkPaperIds.filter((id) => id !== data.paper.id)
        : [...prev.bookmarkPaperIds, data.paper.id],
    }));
  }

  function startPractice() {
    setPracticeMode(true);
    setPracticeFinished(false);
    setShowModelAnswers(false);
    setSecondsLeft((data.paper.duration_minutes ?? 150) * 60);
  }

  function endPractice() {
    setPracticeFinished(true);
  }

  function renderSubQuestions(qNum: number, items: PaperQuestion[]) {
    return (
      <div className="exam-question-block space-y-2.5">
        {items.map((item, idx) => (
          <div key={item.id} className="space-y-2">
            <div className="flex items-start justify-between gap-4 text-[14px] leading-relaxed">
              <div className="flex gap-3">
                <span className="w-8 shrink-0 font-semibold">
                  {idx === 0 ? `Q${qNum}` : ""}
                </span>
                <span className="w-5 shrink-0 font-medium">{item.sub_part})</span>
                <div className="space-y-1">
                  <p>{item.text}</p>
                  {showMetadata && !practiceMode && (
                    <p className="print-hide font-sans text-[11px] text-neutral-600">
                      [{item.co}] · [{item.bloom_level}] · Unit {item.unit_number ?? item.pair_group}
                      {item.topic_title ? ` — ${item.topic_title}` : ""}
                    </p>
                  )}
                </div>
              </div>
              {!practiceMode && (
                <span className="shrink-0 font-semibold">[{item.marks}]</span>
              )}
            </div>

            {showModelAnswers && !practiceMode && item.model_answer && (
              <div className="print-hide ml-16 rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-sans text-xs leading-relaxed text-neutral-800">
                <span className="font-semibold text-neutral-900">Model answer: </span>
                {item.model_answer}
              </div>
            )}

            {practiceMode && !practiceFinished && (
              <div className="print-hide ml-16">
                <textarea
                  rows={2}
                  aria-label={`Your answer notes for Q${qNum}${item.sub_part}`}
                  value={practiceNotes[item.id] ?? ""}
                  onChange={(e) =>
                    setPracticeNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder={`Write your key points / rough work for Q${qNum}${item.sub_part})…`}
                  className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 font-sans text-xs text-neutral-900"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar (App Chrome, hidden in print) */}
      <div className="print-hide flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-clarity-sm lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/subjects/${data.subject.slug}?tab=papers`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-tinted px-3.5 py-1.5 text-xs font-medium text-text hover:border-border-strong"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to {data.subject.code}
          </Link>
          {data.paper.is_model_paper && (
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
              Model / Practice paper
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`${data.paper.file_url}?download=1`}
            download
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-tinted px-3.5 py-1.5 text-xs font-medium text-text hover:border-border-strong"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-text hover:bg-accent-hover"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print
          </button>

          <button
            type="button"
            onClick={toggleBookmark}
            aria-pressed={isBookmarked}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
              isBookmarked
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface text-text-muted hover:text-text"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            {isBookmarked ? "Bookmarked" : "Bookmark"}
          </button>

          <button
            type="button"
            onClick={() => setShowMetadata((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-muted hover:text-text"
          >
            {showMetadata ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showMetadata ? "Hide CO / Bloom's" : "Show CO / Bloom's"}
          </button>

          <button
            type="button"
            onClick={() => setShowModelAnswers((v) => !v)}
            disabled={practiceMode && !practiceFinished}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-muted hover:text-text disabled:opacity-50"
          >
            {showModelAnswers ? "Hide model answers" : "Show model answers"}
          </button>

          {!practiceMode ? (
            <button
              type="button"
              onClick={startPractice}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-soft px-3.5 py-1.5 text-xs font-medium text-accent hover:bg-accent hover:text-accent-text"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Practice mode
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPracticeMode(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-tinted px-3.5 py-1.5 text-xs font-medium text-text"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              Exit practice
            </button>
          )}

          <Link
            href="/takedown"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted hover:text-danger"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Report wrong file
          </Link>
        </div>
      </div>

      {/* Practice Mode Timer & Self-Check Banner */}
      {practiceMode && (
        <div className="print-hide rounded-2xl border border-accent/30 bg-accent-soft p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-accent" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Practice mode · 2h 30m exam simulation
                </p>
                <p className="font-mono text-2xl font-semibold text-text">
                  {formatTimer(secondsLeft)}
                </p>
              </div>
            </div>

            {!practiceFinished ? (
              <button
                type="button"
                onClick={endPractice}
                className="rounded-full bg-accent px-5 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
              >
                Finish &amp; self-check
              </button>
            ) : (
              <div className="flex items-center gap-2 text-sm font-semibold text-accent">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Self-check total: {totalSelfScore} / 70 marks
              </div>
            )}
          </div>

          {practiceFinished && (
            <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
              {pairs.map((p) => (
                <div key={p.pairGroup} className="rounded-xl border border-border bg-surface p-3">
                  <label
                    htmlFor={`self-score-${p.pairGroup}`}
                    className="block text-xs font-medium text-text"
                  >
                    Q{p.qA}/Q{p.qB} (Max {p.pairMarks})
                  </label>
                  <input
                    id={`self-score-${p.pairGroup}`}
                    type="number"
                    min={0}
                    max={p.pairMarks}
                    value={selfScores[p.pairGroup] ?? 0}
                    onChange={(e) =>
                      setSelfScores((prev) => ({
                        ...prev,
                        [p.pairGroup]: Math.min(p.pairMarks, Math.max(0, Number(e.target.value))),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-border bg-bg px-2.5 py-1.5 text-sm text-text"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Grid: A4 Paper Sheet + Marks by Unit Chart */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* A4 White Exam Paper (Always light, even if app has dark surfaces) */}
        <div className="overflow-x-auto lg:col-span-9">
          <article
            aria-label="University question paper"
            className="exam-sheet mx-auto w-full max-w-[210mm] rounded-sm border border-neutral-300 bg-white p-6 font-serif text-neutral-900 shadow-clarity sm:p-12"
          >
            {/* Header Block (Centered) */}
            <header className="border-b border-neutral-900 pb-4 text-center">
              <p className="text-sm font-bold uppercase tracking-wide sm:text-base">
                {data.university_name}
              </p>
              <h1 className="mt-1 text-base font-bold sm:text-lg">
                End Semester Examination, {data.paper.month ?? "May"} {data.paper.year}
              </h1>
              <p className="mt-1 text-sm font-semibold">
                {data.branch.name} — {data.subject.name} ({data.subject.code})
              </p>
              <p className="mt-0.5 text-xs text-neutral-700">
                Semester {ROMAN_SEMESTER[data.subject.semester] ?? data.subject.semester},{" "}
                {data.paper.pattern ?? "2024 Pattern"}
              </p>
            </header>

            {/* Info Row */}
            <div className="mt-3 space-y-1 border-b border-neutral-900 pb-3 text-xs font-medium sm:text-sm">
              <div className="flex items-center justify-between">
                <span>Time: 2 Hours 30 Minutes</span>
                <span>Max. Marks: {data.paper.max_marks ?? 70}</span>
              </div>
              <div>
                <span>Seat No.: ________________</span>
              </div>
            </div>

            {/* Instructions to candidates */}
            <div className="mt-4 border-b border-neutral-400 pb-4 text-xs sm:text-sm">
              <p className="font-bold">Instructions to candidates:</p>
              <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
                {(data.paper.instructions ?? []).map((inst) => (
                  <li key={inst}>{inst}</li>
                ))}
              </ol>
            </div>

            {/* Questions (Q1 OR Q2, Q3 OR Q4, Q5 OR Q6, Q7 OR Q8) */}
            <div className="mt-6 space-y-7">
              {pairs.map((pair) => (
                <section key={pair.pairGroup} className="space-y-4">
                  {renderSubQuestions(pair.qA, pair.groupA)}
                  <div className="text-center text-xs font-bold tracking-widest text-neutral-700">
                    OR
                  </div>
                  {renderSubQuestions(pair.qB, pair.groupB)}
                </section>
              ))}
            </div>
          </article>
        </div>

        {/* Marks by Unit Mini Chart (Hidden in print) */}
        <aside className="print-hide rounded-2xl border border-border bg-surface p-5 shadow-clarity-sm lg:col-span-3">
          <h2 className="font-heading text-lg font-semibold text-text">Marks by unit</h2>
          <p className="mt-1 text-xs text-text-muted">
            Attempt-path weightage totaling 70 marks.
          </p>

          <ul className="mt-4 space-y-3.5">
            {pairs.map((pair) => {
              const pct = Math.round((pair.pairMarks / 70) * 100);
              return (
                <li key={pair.pairGroup}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-text">
                      Unit {pair.unitNumber} (Q{pair.qA}/Q{pair.qB})
                    </span>
                    <span className="font-mono text-accent">{pair.pairMarks}M</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-tinted">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
