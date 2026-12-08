"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, FileText, Layers, Search as SearchIcon } from "lucide-react";
import type { SearchResults } from "@/lib/data/study-repository";
import { EmptyState } from "@/components/ui/state-blocks";

const EXAMPLE_QUERIES = [
  "Thermodynamics 2022 end-sem",
  "Operating Systems",
  "Banker's Algorithm",
  "DBMS 2024",
];

export function SearchWorkspace({
  initialQuery,
  results,
}: {
  initialQuery: string;
  results: SearchResults;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  }

  const totalCount =
    results.subjects.length + results.papers.length + results.topics.length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Global search</p>
        <h1 className="mt-1.5 font-heading text-3xl font-medium text-text sm:text-4xl">
          Find any subject, paper, or topic
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Combine subject names, years, or exam types—for example{" "}
          <span className="font-mono text-xs text-text">Thermodynamics 2022 end-sem</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="global-search-input" className="visually-hidden">
          Search subjects, papers, and syllabus topics
        </label>
        <div className="relative flex-1">
          <SearchIcon
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle"
            aria-hidden="true"
          />
          <input
            id="global-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search e.g. Thermodynamics 2022 end-sem"
            className="w-full rounded-full border border-border bg-surface py-3 pl-11 pr-4 text-sm text-text shadow-clarity-sm placeholder:text-text-subtle"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-text-muted">Try:</span>
        {EXAMPLE_QUERIES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              setQuery(example);
              router.push(`/search?q=${encodeURIComponent(example)}`);
            }}
            className="rounded-full border border-border bg-surface px-3 py-1 text-text-muted transition-colors hover:border-border-strong hover:text-text"
          >
            {example}
          </button>
        ))}
      </div>

      {totalCount === 0 ? (
        <EmptyState
          title={`No matches found for "${initialQuery}"`}
          description="Try fewer words (for example just 'Thermodynamics' or 'Operating Systems') or browse all seeded branches."
          nextStepLabel="Browse all subjects"
          nextStepHref="/browse"
        />
      ) : (
        <div className="space-y-8">
          {results.papers.length > 0 && (
            <section aria-labelledby="search-papers">
              <h2
                id="search-papers"
                className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
              >
                <FileText className="h-5 w-5 text-accent" aria-hidden="true" />
                Question papers ({results.papers.length})
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {results.papers.map((paper) => (
                  <article
                    key={paper.id}
                    className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium uppercase text-accent">
                          {paper.exam_type}
                        </span>
                        <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono text-text">
                          {paper.year}
                        </span>
                        <span className="text-text-muted">{paper.marks} marks</span>
                      </div>
                      <h3 className="mt-2 font-heading text-lg font-medium text-text">
                        {paper.title}
                      </h3>
                      <p className="mt-1 text-xs text-text-muted">{paper.subject_name}</p>
                    </div>
                    <div className="mt-4">
                      <Link
                        href={`/subjects/${paper.subject_slug}?tab=papers`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                      >
                        Open paper in subject
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {results.subjects.length > 0 && (
            <section aria-labelledby="search-subjects">
              <h2
                id="search-subjects"
                className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
              >
                <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
                Subjects ({results.subjects.length})
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {results.subjects.map((subj) => (
                  <article
                    key={subj.id}
                    className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
                  >
                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono text-text">
                        {subj.code}
                      </span>
                      <span>{subj.branch?.name ?? "Engineering"}</span>
                      <span>· Sem {subj.semester}</span>
                    </div>
                    <h3 className="mt-2 font-heading text-xl font-medium text-text">
                      <Link href={`/subjects/${subj.slug}`} className="hover:text-accent">
                        {subj.name}
                      </Link>
                    </h3>
                    {subj.description && (
                      <p className="mt-1 text-sm text-text-muted">{subj.description}</p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {results.topics.length > 0 && (
            <section aria-labelledby="search-topics">
              <h2
                id="search-topics"
                className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
              >
                <Layers className="h-5 w-5 text-accent" aria-hidden="true" />
                Syllabus topics ({results.topics.length})
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {results.topics.map((topic) => (
                  <article
                    key={topic.id}
                    className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
                  >
                    <p className="text-xs text-accent">
                      {topic.subject_name} · {topic.unit_title}
                    </p>
                    <h3 className="mt-1 font-heading text-lg font-medium text-text">
                      <Link
                        href={`/subjects/${topic.subject_slug}?tab=syllabus`}
                        className="hover:text-accent"
                      >
                        {topic.title}
                      </Link>
                    </h3>
                    {topic.subtopics.length > 0 && (
                      <p className="mt-1 text-xs text-text-muted">
                        {topic.subtopics.join(" · ")}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
