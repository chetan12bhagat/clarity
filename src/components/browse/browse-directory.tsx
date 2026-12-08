"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, FlaskConical, Layers } from "lucide-react";
import { EmptyState } from "@/components/ui/state-blocks";
import type { Branch, Subject } from "@/lib/types";

export function BrowseDirectory({
  branches,
  subjects,
}: {
  branches: Branch[];
  subjects: Subject[];
}) {
  const [selectedBranchId, setSelectedBranchId] = useState<string>("all");
  const [selectedSemester, setSelectedSemester] = useState<number | "all">("all");

  const filtered = useMemo(() => {
    return subjects.filter((s) => {
      if (selectedBranchId !== "all" && s.branch_id !== selectedBranchId) return false;
      if (selectedSemester !== "all" && s.semester !== selectedSemester) return false;
      return true;
    });
  }, [subjects, selectedBranchId, selectedSemester]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Directory</p>
        <h1 className="mt-1.5 font-heading text-3xl font-medium text-text sm:text-4xl">
          Browse by branch and semester
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text-muted">
          Explore approved question papers, unit-wise syllabi, and lab manuals across all
          engineering departments.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="browse-branch" className="block text-xs font-medium text-text-muted">
            Branch
          </label>
          <select
            id="browse-branch"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
          >
            <option value="all">All engineering branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-52">
          <label htmlFor="browse-semester" className="block text-xs font-medium text-text-muted">
            Semester
          </label>
          <select
            id="browse-semester"
            value={selectedSemester}
            onChange={(e) =>
              setSelectedSemester(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
          >
            <option value="all">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={sem}>
                Semester {sem}
              </option>
            ))}
          </select>
        </div>

        {(selectedBranchId !== "all" || selectedSemester !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSelectedBranchId("all");
              setSelectedSemester("all");
            }}
            className="rounded-full border border-border px-4 py-2 text-xs font-medium text-text-muted hover:text-text"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Branch pills summary */}
      <div className="flex flex-wrap gap-2">
        {branches.map((branch) => {
          const active = selectedBranchId === branch.id;
          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => setSelectedBranchId(active ? "all" : branch.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-accent bg-accent text-accent-text"
                  : "border-border bg-surface text-text-muted hover:border-border-strong hover:text-text"
              }`}
            >
              {branch.name}
            </button>
          );
        })}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No subjects in this filter yet"
          description="Try clearing your filters to view Computer Semester 4 (Operating Systems, DBMS, Computer Networks) and Mechanical Semester 3 (Thermodynamics), or contribute a paper."
          nextStepLabel="Show all seeded subjects"
          onAction={() => {
            setSelectedBranchId("all");
            setSelectedSemester("all");
          }}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((subject) => (
            <article
              key={subject.id}
              className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                  <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono font-medium text-text">
                    {subject.code}
                  </span>
                  <span>{subject.branch?.name ?? "Engineering"}</span>
                  <span aria-hidden="true">·</span>
                  <span>Sem {subject.semester}</span>
                </div>
                <h2 className="mt-3 font-heading text-xl font-medium text-text">
                  <Link href={`/subjects/${subject.slug}`} className="hover:text-accent">
                    {subject.name}
                  </Link>
                </h2>
                {subject.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-text-muted">{subject.description}</p>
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
    </div>
  );
}
