"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { ErrorState } from "@/components/ui/state-blocks";
import { validateFullPaper } from "@/lib/full-paper/validation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { Branch, PaperQuestion, Subject, Unit } from "@/lib/types";

export function PaperGenerator({
  branches,
  subjects,
  unitsBySubject,
}: {
  branches: Branch[];
  subjects: Subject[];
  unitsBySubject: Record<string, Unit[]>;
}) {
  const router = useRouter();
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [semester, setSemester] = useState(4);

  const filteredSubjects = useMemo(
    () => subjects.filter((s) => s.branch_id === branchId && s.semester === semester),
    [subjects, branchId, semester]
  );

  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const activeSubject =
    filteredSubjects.find((s) => s.id === subjectId) ?? filteredSubjects[0] ?? subjects[0];

  const [pattern, setPattern] = useState("2024 Pattern");
  const [month, setMonth] = useState("May");
  const [year, setYear] = useState(2025);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [questions, setQuestions] = useState<PaperQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const subjectUnits = useMemo(
    () => (activeSubject ? unitsBySubject[activeSubject.id] ?? [] : []),
    [activeSubject, unitsBySubject]
  );

  const validation = useMemo(
    () => (questions.length > 0 ? validateFullPaper(questions) : null),
    [questions]
  );

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSubject) return;
    setGenerating(true);
    setError(null);
    setSavedMsg(null);

    try {
      const res = await fetch("/api/papers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: activeSubject.name,
          subjectCode: activeSubject.code,
          pattern,
          month,
          year,
          units: subjectUnits.map((u) => ({
            id: u.id,
            unit_number: u.unit_number,
            title: u.title,
            topics: (u.topics ?? []).map((t) => ({ id: t.id, title: t.title })),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate paper");
      } else {
        setQuestions(data.questions ?? []);
      }
    } catch {
      setError("Network error while generating paper.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSavePaper() {
    if (!activeSubject || !validation?.valid) return;
    setSaving(true);
    setError(null);

    const supabase = createBrowserSupabase();
    if (supabase) {
      const { data: paperRow, error: pErr } = await supabase
        .from("papers")
        .insert({
          subject_id: activeSubject.id,
          title: `${activeSubject.name} — Model / Practice Paper (${month} ${year})`,
          year,
          month,
          pattern,
          exam_type: "end-sem",
          marks: 70,
          max_marks: 70,
          duration_minutes: 150,
          is_model_paper: true,
          file_url: "/api/sample-pdf/os-2024-end-sem",
          source_credit: "Clarity Model / Practice Paper Generator",
          status: "approved",
        })
        .select("id")
        .single();

      if (pErr || !paperRow) {
        setError(pErr?.message ?? "Could not save paper.");
        setSaving(false);
        return;
      }

      const { error: qErr } = await supabase.from("paper_questions").insert(
        questions.map((q) => ({
          paper_id: paperRow.id,
          q_number: q.q_number,
          pair_group: q.pair_group,
          sub_part: q.sub_part,
          text: q.text,
          marks: q.marks,
          unit_id: q.unit_id,
          topic_id: q.topic_id,
          co: q.co,
          bloom_level: q.bloom_level,
          has_diagram: q.has_diagram,
          model_answer: q.model_answer,
        }))
      );

      if (qErr) {
        setError(qErr.message);
        setSaving(false);
        return;
      }

      setSaving(false);
      router.push(`/papers/${paperRow.id}`);
      return;
    }

    setSaving(false);
    setSavedMsg("Model / Practice paper validated (70 marks) and ready for preview.");
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Admin &amp; contributor tool
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-semibold text-text sm:text-4xl">
          Full Paper Generator (70 Marks)
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Generates a structured End-Semester Model / Practice paper strictly from syllabus units
          and topics, validated to 70 marks before saving.
        </p>
      </div>

      {error && (
        <ErrorState
          title="Generator error"
          description={error}
          fixHint="Ensure the selected subject has syllabus units and all attempt-path marks equal 70."
        />
      )}

      {savedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-accent/30 bg-accent-soft p-4 text-sm text-text"
        >
          <Check className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="grid gap-4 rounded-2xl border border-border bg-surface p-6 shadow-clarity-sm sm:grid-cols-2 lg:grid-cols-3"
      >
        <div>
          <label htmlFor="gen-branch" className="block text-xs font-medium text-text-muted">
            Branch
          </label>
          <select
            id="gen-branch"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="gen-sem" className="block text-xs font-medium text-text-muted">
            Semester
          </label>
          <select
            id="gen-sem"
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={sem}>
                Semester {sem}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="gen-subject" className="block text-xs font-medium text-text-muted">
            Subject
          </label>
          <select
            id="gen-subject"
            value={activeSubject?.id ?? ""}
            onChange={(e) => setSubjectId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text"
          >
            {(filteredSubjects.length > 0 ? filteredSubjects : subjects).map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="gen-pattern" className="block text-xs font-medium text-text-muted">
            Pattern
          </label>
          <input
            id="gen-pattern"
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>

        <div>
          <label htmlFor="gen-month" className="block text-xs font-medium text-text-muted">
            Exam month
          </label>
          <input
            id="gen-month"
            type="text"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>

        <div>
          <label htmlFor="gen-year" className="block text-xs font-medium text-text-muted">
            Exam year
          </label>
          <input
            id="gen-year"
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            disabled={generating || subjectUnits.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-accent-text hover:bg-accent-hover disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {generating ? "Generating 70-mark paper…" : "Generate paper"}
          </button>
        </div>
      </form>

      {questions.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-semibold text-text">
                Editable Draft · Model / Practice paper
              </h2>
              <p className="text-xs text-text-muted">
                Attempt-path total:{" "}
                <span className={validation?.valid ? "font-semibold text-success" : "font-semibold text-danger"}>
                  {validation?.attemptPathMarks ?? 0} / 70 marks
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleSavePaper}
              disabled={!validation?.valid || saving}
              className="rounded-full bg-accent px-5 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Model / Practice Paper"}
            </button>
          </div>

          {validation && !validation.valid && (
            <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-xs text-danger">
              {validation.errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-12"
              >
                <div className="sm:col-span-1">
                  <span className="font-mono text-xs font-semibold text-accent">
                    Q{q.q_number}
                    {q.sub_part})
                  </span>
                </div>
                <div className="sm:col-span-8">
                  <input
                    type="text"
                    aria-label={`Question ${q.q_number}${q.sub_part} text`}
                    value={q.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuestions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, text: val } : item))
                      );
                    }}
                    className="w-full rounded-lg border border-border bg-bg px-3 py-1.5 text-sm text-text"
                  />
                </div>
                <div className="sm:col-span-1">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    aria-label={`Question ${q.q_number}${q.sub_part} marks`}
                    value={q.marks}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuestions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, marks: val } : item))
                      );
                    }}
                    className="w-full rounded-lg border border-border bg-bg px-2 py-1.5 text-sm text-text"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs text-text-muted sm:col-span-2">
                  <span>{q.co}</span>
                  <span>·</span>
                  <span>{q.bloom_level}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
