"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, FileText, Layers, NotebookPen, Plus, Trash2, WifiOff } from "lucide-react";
import { usePreferences } from "@/components/preferences-provider";
import { EmptyState } from "@/components/ui/state-blocks";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { Paper, Subject, Topic } from "@/lib/types";

export function SavedWorkspace({
  papers,
  subjects,
  topics,
}: {
  papers: Paper[];
  subjects: Subject[];
  topics: Topic[];
}) {
  const { studyState, updateStudyState } = usePreferences();

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteSubjectId, setNoteSubjectId] = useState(subjects[0]?.id ?? "");
  const [noteSavedMsg, setNoteSavedMsg] = useState<string | null>(null);

  const savedPapers = useMemo(
    () => papers.filter((p) => studyState.bookmarkPaperIds.includes(p.id)),
    [papers, studyState.bookmarkPaperIds]
  );

  const savedTopics = useMemo(
    () => topics.filter((t) => studyState.bookmarkTopicIds.includes(t.id)),
    [topics, studyState.bookmarkTopicIds]
  );

  async function removePaperBookmark(paperId: string) {
    updateStudyState((prev) => ({
      ...prev,
      bookmarkPaperIds: prev.bookmarkPaperIds.filter((id) => id !== paperId),
    }));
    const supabase = createBrowserSupabase();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("paper_id", paperId);
    }
  }

  async function removeTopicBookmark(topicId: string) {
    updateStudyState((prev) => ({
      ...prev,
      bookmarkTopicIds: prev.bookmarkTopicIds.filter((id) => id !== topicId),
    }));
    const supabase = createBrowserSupabase();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("topic_id", topicId);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setNoteSavedMsg(null);

    const subj = subjects.find((s) => s.id === noteSubjectId);
    const newNote = {
      id: `note-${Date.now()}`,
      user_id: "local",
      subject_id: noteSubjectId || null,
      paper_id: null,
      topic_id: null,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      updated_at: new Date().toISOString(),
      subject_name: subj?.name ?? "General",
    };

    const supabase = createBrowserSupabase();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("notes")
          .insert({
            user_id: user.id,
            subject_id: noteSubjectId || null,
            title: newNote.title,
            content: newNote.content,
          })
          .select("id")
          .maybeSingle();
        if (data?.id) newNote.id = data.id;
      }
    }

    updateStudyState((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
    }));

    setNoteTitle("");
    setNoteContent("");
    setNoteSavedMsg("Note saved");
  }

  async function handleDeleteNote(noteId: string) {
    updateStudyState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
    const supabase = createBrowserSupabase();
    if (supabase) {
      await supabase.from("notes").delete().eq("id", noteId);
    }
  }

  return (
    <div className="space-y-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Saved &amp; notes
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-medium text-text sm:text-4xl">
          Bookmarks and personal notes
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Your bookmarked question papers, saved syllabus topics, offline PDFs, and quick revision
          notes.
        </p>
      </div>

      {/* Offline PDFs shelf */}
      <section aria-labelledby="offline-pdfs-heading">
        <div className="rounded-[var(--radius-lg)] border border-border bg-accent-soft/60 p-6">
          <h2
            id="offline-pdfs-heading"
            className="flex items-center gap-2 font-heading text-xl font-medium text-text"
          >
            <WifiOff className="h-5 w-5 text-accent" aria-hidden="true" />
            Offline library ({studyState.offlinePdfUrls.length})
          </h2>
          {studyState.offlinePdfUrls.length === 0 ? (
            <p className="mt-2 text-sm text-text-muted">
              No PDFs cached offline yet. Open any subject&apos;s Papers tab and click{" "}
              <strong>Save for offline</strong> or <strong>Download</strong> to read without
              internet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {studyState.offlinePdfUrls.map((url) => {
                const matched = papers.find((p) => p.file_url === url);
                return (
                  <li
                    key={url}
                    className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-border bg-surface px-4 py-2.5 text-sm"
                  >
                    <span className="truncate font-medium text-text">
                      {matched?.title ?? url.split("/").pop()}
                    </span>
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-xs font-medium text-accent hover:underline"
                    >
                      Open offline PDF
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Bookmarked Papers & Topics */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="saved-papers-heading" className="space-y-4">
          <h2
            id="saved-papers-heading"
            className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
          >
            <FileText className="h-5 w-5 text-accent" aria-hidden="true" />
            Saved papers ({savedPapers.length})
          </h2>

          {savedPapers.length === 0 ? (
            <EmptyState
              title="No saved papers yet"
              description="Bookmark any previous year paper inside a subject so it sits right here before exam week."
              nextStepLabel="Browse subjects"
              nextStepHref="/browse"
            />
          ) : (
            <div className="space-y-3">
              {savedPapers.map((paper) => {
                const subj = subjects.find((s) => s.id === paper.subject_id);
                return (
                  <article
                    key={paper.id}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-clarity-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-accent">
                        {subj?.name ?? "Subject"} · {paper.year} · {paper.exam_type}
                      </p>
                      <Link
                        href={`/subjects/${subj?.slug ?? "operating-systems"}?tab=papers`}
                        className="mt-0.5 block truncate font-medium text-text hover:text-accent"
                      >
                        {paper.title}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePaperBookmark(paper.id)}
                      aria-label={`Remove bookmark for ${paper.title}`}
                      className="shrink-0 rounded-full border border-border p-2 text-text-muted hover:text-danger"
                    >
                      <Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="saved-topics-heading" className="space-y-4">
          <h2
            id="saved-topics-heading"
            className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
          >
            <Layers className="h-5 w-5 text-accent" aria-hidden="true" />
            Saved topics ({savedTopics.length})
          </h2>

          {savedTopics.length === 0 ? (
            <EmptyState
              title="No saved syllabus topics yet"
              description="Open a subject's Syllabus tab and click Save topic on high-weightage units to build your quick revision list."
              nextStepLabel="Open Operating Systems syllabus"
              nextStepHref="/subjects/operating-systems?tab=syllabus"
            />
          ) : (
            <div className="space-y-3">
              {savedTopics.map((topic) => (
                <article
                  key={topic.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-clarity-sm"
                >
                  <div>
                    <p className="font-medium text-text">{topic.title}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {topic.subtopics.join(" · ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTopicBookmark(topic.id)}
                    aria-label={`Remove saved topic ${topic.title}`}
                    className="shrink-0 rounded-full border border-border p-2 text-text-muted hover:text-danger"
                  >
                    <Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Personal Notes */}
      <section aria-labelledby="personal-notes-heading" className="space-y-5">
        <h2
          id="personal-notes-heading"
          className="flex items-center gap-2 font-heading text-2xl font-medium text-text"
        >
          <NotebookPen className="h-5 w-5 text-accent" aria-hidden="true" />
          Personal notes ({studyState.notes.length})
        </h2>

        <form
          onSubmit={handleAddNote}
          className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="note-title" className="block text-sm font-medium text-text">
                Note title
              </label>
              <input
                id="note-title"
                type="text"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="e.g. LRU vs Belady's anomaly reminder"
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
              />
            </div>

            <div>
              <label htmlFor="note-subject" className="block text-sm font-medium text-text">
                Subject
              </label>
              <select
                id="note-subject"
                value={noteSubjectId}
                onChange={(e) => setNoteSubjectId(e.target.value)}
                className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="note-content" className="block text-sm font-medium text-text">
              Revision note
            </label>
            <textarea
              id="note-content"
              rows={3}
              required
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write key formulas, edge cases, or viva pointers…"
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-border bg-bg px-3.5 py-2 text-sm text-text"
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            {noteSavedMsg ? (
              <p role="status" className="text-xs font-medium text-success">
                {noteSavedMsg}
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save note
            </button>
          </div>
        </form>

        {studyState.notes.length === 0 ? (
          <EmptyState
            title="No personal notes yet"
            description="Write short revision reminders above so formulas and viva answers stay next to your bookmarked papers."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {studyState.notes.map((note) => (
              <article
                key={note.id}
                className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-clarity-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-accent">
                      {note.subject_name ?? "General"}
                    </p>
                    <h3 className="mt-1 font-heading text-lg font-medium text-text">
                      {note.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    aria-label={`Delete note ${note.title}`}
                    className="rounded-full p-1.5 text-text-muted hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{note.content}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
