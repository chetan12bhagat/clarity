"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, FileText, FlaskConical, Layers, SlidersHorizontal } from "lucide-react";
import { usePreferences } from "@/components/preferences-provider";
import { EmptyState } from "@/components/ui/state-blocks";
import type { Branch, Profile, Subject } from "@/lib/types";

export function HomeDashboard({
  branches,
  subjects,
  profile,
}: {
  branches: Branch[];
  subjects: Subject[];
  profile: Profile | null;
}) {
  const { studyState, updateStudyState } = usePreferences();

  const activeBranchId = profile?.branch_id ?? studyState.branchId;
  const activeSemester = profile?.semester ?? studyState.semester;
  const activeExamDate = profile?.exam_date ?? studyState.examDate;
  const activeExamLabel = profile?.exam_label ?? studyState.examLabel ?? "Upcoming Exams";

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeBranchId) ?? branches[0],
    [branches, activeBranchId]
  );

  const semesterSubjects = useMemo(
    () =>
      subjects.filter(
        (s) => s.branch_id === activeBranch?.id && s.semester === activeSemester
      ),
    [subjects, activeBranch, activeSemester]
  );

  const daysRemaining = useMemo(() => {
    if (!activeExamDate) return null;
    const target = new Date(activeExamDate);
    const today = new Date();
    const diffMs = target.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }, [activeExamDate]);

  return (
    <div className="space-y-10">
      {/* Top welcome + saved branch & semester */}
      <section className="flex flex-col justify-between gap-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Your study desk
          </p>
          <h1 className="mt-1.5 font-heading text-3xl font-medium text-text sm:text-4xl">
            {activeBranch ? activeBranch.name : "Engineering"} · Semester {activeSemester}
          </h1>
          <p className="mt-1.5 text-sm text-text-muted">
            {profile?.full_name
              ? `Welcome back, ${profile.full_name}. Less hunting, more steady revision.`
              : "Opened on your saved branch and semester. Less hunting, more clarity."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-tinted px-4 py-2 text-xs font-medium text-text transition-colors hover:border-border-strong"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Change branch / semester
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-text transition-colors hover:bg-accent-hover"
          >
            Search papers
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Exam countdown + quick branch/sem jump */}
      <section className="grid gap-6 md:grid-cols-3">
        <article className="rounded-[var(--radius-lg)] border border-border bg-accent-soft/75 p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Exam countdown
            </span>
            <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          {daysRemaining !== null ? (
            <>
              <p className="mt-3 font-heading text-4xl font-medium text-text">
                {daysRemaining > 0
                  ? `${daysRemaining} days`
                  : daysRemaining === 0
                    ? "Today"
                    : "Completed"}
              </p>
              <p className="mt-1 text-sm text-text-muted">
                {activeExamLabel} ({activeExamDate})
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-text-muted">
              No exam date set yet.{" "}
              <Link href="/onboarding" className="font-medium text-accent underline">
                Add exam date
              </Link>
            </p>
          )}
        </article>

        <article className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm md:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-medium text-text">Recently viewed</h2>
            <Clock className="h-4 w-4 text-text-subtle" aria-hidden="true" />
          </div>

          {studyState.recentlyViewed.length === 0 ? (
            <p className="mt-3 text-sm text-text-muted">
              Subjects and papers you open will appear here for quick return.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {studyState.recentlyViewed.slice(0, 4).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <Link
                      href={item.href}
                      className="block truncate text-sm font-medium text-text hover:text-accent"
                    >
                      {item.label}
                    </Link>
                    <p className="text-xs capitalize text-text-subtle">{item.item_type}</p>
                  </div>
                  <Link
                    href={item.href}
                    className="shrink-0 text-xs font-medium text-accent hover:underline"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      {/* Subjects for saved branch & semester */}
      <section aria-labelledby="subjects-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="subjects-heading" className="font-heading text-2xl font-medium text-text">
              Your Semester {activeSemester} subjects
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Open any subject for past papers, unit-by-unit syllabus tracking, and lab practicals.
            </p>
          </div>
          <Link href="/browse" className="text-sm font-medium text-accent hover:underline">
            Browse all branches
          </Link>
        </div>

        {semesterSubjects.length === 0 ? (
          <EmptyState
            title={`No subjects seeded for ${activeBranch?.name ?? "this branch"} · Semester ${activeSemester} yet`}
            description="Sample subjects are currently loaded for Computer Engineering Semester 4 (Operating Systems, DBMS, Computer Networks) and Mechanical Semester 3 (Thermodynamics)."
            nextStepLabel="Switch to Computer Semester 4"
            onAction={() => {
              updateStudyState((prev) => ({
                ...prev,
                branchId: "22222222-0001-4000-8000-000000000001",
                year: 2,
                semester: 4,
              }));
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {semesterSubjects.map((subject) => (
              <article
                key={subject.id}
                className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm transition-colors hover:border-border-strong"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono text-xs font-medium text-text">
                      {subject.code}
                    </span>
                    <span className="text-xs text-text-muted">{subject.credits} credits</span>
                  </div>
                  <h3 className="mt-3 font-heading text-xl font-medium text-text">
                    <Link href={`/subjects/${subject.slug}`} className="hover:text-accent">
                      {subject.name}
                    </Link>
                  </h3>
                  {subject.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-text-muted">
                      {subject.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      {subject.paper_count ?? 0} papers
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      {subject.unit_count ?? 0} units
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FlaskConical className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      {subject.practical_count ?? 0} labs
                    </span>
                  </div>

                  <Link
                    href={`/subjects/${subject.slug}`}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-accent-soft px-4 py-2 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-accent-text"
                  >
                    Open subject
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
