"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
  Play,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  LANGUAGE_LIST,
  SUPPORTED_LANGUAGES,
  type CodeLanguage,
} from "@/lib/playground/languages";
import {
  parseErrorLine,
  runJavaScriptInWorker,
  runPythonInBrowser,
} from "@/lib/playground/browser-runners";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { absoluteUrl } from "@/lib/site";
import type { CodeSnippet, RunResult } from "@/lib/types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[22rem] items-center justify-center rounded-xl border border-border bg-surface-tinted text-xs text-text-muted">
      Loading code editor…
    </div>
  ),
});

const MOBILE_SYMBOLS = ["{", "}", "(", ")", "[", "]", ";", ":", '"', "'", "<", ">", "=", "+", "-", "*", "/"];
const DRAFT_KEY_PREFIX = "clarity-code-draft-v1:";
const LOCAL_SNIPPETS_KEY = "clarity-local-snippets-v1";

type FontSizePreset = "small" | "medium" | "large";
const FONT_SIZES: Record<FontSizePreset, number> = {
  small: 12,
  medium: 14,
  large: 16,
};

export function CodeWorkspace({
  initialLanguage = "c",
  initialCode,
  initialStdin = "",
  expectedOutput,
  practicalId,
  initialTitle = "Untitled Program",
  compact = false,
  initialSnippets = [],
}: {
  initialLanguage?: CodeLanguage;
  initialCode?: string;
  initialStdin?: string;
  expectedOutput?: string;
  practicalId?: string;
  initialTitle?: string;
  compact?: boolean;
  initialSnippets?: CodeSnippet[];
}) {
  const [language, setLanguage] = useState<CodeLanguage>(initialLanguage);
  const [code, setCode] = useState<string>(
    initialCode ?? SUPPORTED_LANGUAGES[initialLanguage].starterTemplate
  );
  const [stdin, setStdin] = useState<string>(initialStdin);
  const [title, setTitle] = useState<string>(initialTitle);
  const [fontSize, setFontSize] = useState<FontSizePreset>("medium");
  const [rightTab, setRightTab] = useState<"input" | "output" | "errors">("output");
  const [pythonInBrowser, setPythonInBrowser] = useState<boolean>(true);

  const [running, setRunning] = useState(false);
  const [runStatusLabel, setRunStatusLabel] = useState<string>("Ready");
  const [result, setResult] = useState<RunResult | null>(null);
  const [outputCheck, setOutputCheck] = useState<"match" | "mismatch" | null>(null);

  // Saved snippets & My Code sidebar
  const [snippets, setSnippets] = useState<CodeSnippet[]>(initialSnippets);
  const [activeSnippetId, setActiveSnippetId] = useState<string | null>(null);
  const [showMyCode, setShowMyCode] = useState<boolean>(!compact);
  const [snippetSearch, setSnippetSearch] = useState("");
  const [snippetLangFilter, setSnippetLangFilter] = useState<CodeLanguage | "all">("all");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const editorRef = useRef<{
    getAction?: (id: string) => { run: () => Promise<void> } | undefined;
    trigger?: (source: string, handlerId: string, payload: unknown) => void;
    getModel?: () => unknown;
    deltaDecorations?: (old: string[], next: unknown[]) => string[];
  } | null>(null);
  const decorationsRef = useRef<string[]>([]);

  const draftKey = `${DRAFT_KEY_PREFIX}${practicalId ?? "playground"}`;

  // Load local snippets + autosaved draft on mount
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const rawSnippets = localStorage.getItem(LOCAL_SNIPPETS_KEY);
        if (rawSnippets) {
          const parsed = JSON.parse(rawSnippets) as CodeSnippet[];
          setSnippets((prev) => {
            const ids = new Set(prev.map((s) => s.id));
            return [...prev, ...parsed.filter((s) => !ids.has(s.id))];
          });
        }
        if (!initialCode) {
          const rawDraft = localStorage.getItem(draftKey);
          if (rawDraft) {
            const draft = JSON.parse(rawDraft) as {
              language?: CodeLanguage;
              code?: string;
              stdin?: string;
            };
            if (draft.language && SUPPORTED_LANGUAGES[draft.language]) {
              setLanguage(draft.language);
            }
            if (typeof draft.code === "string") setCode(draft.code);
            if (typeof draft.stdin === "string") setStdin(draft.stdin);
          }
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      cancelled = true;
    };
  }, [draftKey, initialCode]);

  // Autosave draft every 3 seconds
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ language, code, stdin }));
      } catch {
        // Ignore
      }
    }, 1500);
    return () => window.clearTimeout(id);
  }, [draftKey, language, code, stdin]);

  // Highlight error line in Monaco when errors occur
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor?.deltaDecorations) return;
    const errText = result?.compile_output || result?.stderr || "";
    const line = parseErrorLine(errText);
    if (line) {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
        {
          range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
          options: { isWholeLine: true, className: "bg-danger-soft" },
        },
      ]);
    } else {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);
    }
  }, [result]);

  const handleRun = useCallback(async () => {
    setRunning(true);
    setRunStatusLabel("Running");
    setOutputCheck(null);

    try {
      let res: RunResult;

      if (language === "javascript") {
        res = await runJavaScriptInWorker(code, stdin);
      } else if (language === "python" && pythonInBrowser) {
        res = await runPythonInBrowser(code, stdin);
      } else {
        const apiRes = await fetch("/api/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language, source_code: code, stdin }),
        });
        const data = await apiRes.json();
        if (!apiRes.ok) {
          res = {
            stdout: "",
            stderr: data.error ?? "Code runner error.",
            compile_output: "",
            status: "Error",
            time: null,
            memory: null,
          };
        } else {
          res = data as RunResult;
        }
      }

      setResult(res);
      const hasErrors = Boolean(res.compile_output || res.stderr);
      setRightTab(hasErrors ? "errors" : "output");
      setRunStatusLabel(res.status === "Accepted" ? "Finished" : res.status);
    } catch {
      setResult({
        stdout: "",
        stderr: "Code runner is unavailable right now. Your code is saved. Try again in a minute.",
        compile_output: "",
        status: "Unavailable",
        time: null,
        memory: null,
      });
      setRightTab("errors");
      setRunStatusLabel("Unavailable");
    } finally {
      setRunning(false);
    }
  }, [language, code, stdin, pythonInBrowser]);

  const handleSave = useCallback(
    async (asNew = false) => {
      setSaveMessage(null);
      const now = new Date().toISOString();
      const targetId = asNew || !activeSnippetId ? `snip-${Date.now()}` : activeSnippetId;

      const snippet: CodeSnippet = {
        id: targetId,
        user_id: "local",
        title: title.trim() || "Untitled Program",
        language,
        source_code: code,
        stdin,
        practical_id: practicalId ?? null,
        is_public: false,
        created_at: now,
        updated_at: now,
      };

      const supabase = createBrowserSupabase();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          if (asNew || !activeSnippetId || activeSnippetId.startsWith("snip-")) {
            const { data } = await supabase
              .from("code_snippets")
              .insert({
                user_id: user.id,
                title: snippet.title,
                language: snippet.language,
                source_code: snippet.source_code,
                stdin: snippet.stdin,
                practical_id: snippet.practical_id,
              })
              .select("*")
              .single();
            if (data) snippet.id = data.id;
          } else {
            await supabase
              .from("code_snippets")
              .update({
                title: snippet.title,
                language: snippet.language,
                source_code: snippet.source_code,
                stdin: snippet.stdin,
                updated_at: now,
              })
              .eq("id", activeSnippetId);
          }
        }
      }

      setSnippets((prev) => {
        const next = [snippet, ...prev.filter((s) => s.id !== snippet.id)];
        try {
          localStorage.setItem(LOCAL_SNIPPETS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
      setActiveSnippetId(snippet.id);
      setSaveMessage(asNew ? "Saved as new snippet" : "Snippet saved");
    },
    [activeSnippetId, title, language, code, stdin, practicalId]
  );

  // Keyboard shortcuts: Ctrl/Cmd+Enter -> Run, Ctrl/Cmd+S -> Save
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleRun();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRun, handleSave]);

  function handleLanguageChange(nextLang: CodeLanguage) {
    setLanguage(nextLang);
    setCode(SUPPORTED_LANGUAGES[nextLang].starterTemplate);
    setResult(null);
    setOutputCheck(null);
  }

  function handleReset() {
    setCode(initialCode ?? SUPPORTED_LANGUAGES[language].starterTemplate);
    setResult(null);
    setOutputCheck(null);
  }

  function handleFormat() {
    editorRef.current?.getAction?.("editor.action.formatDocument")?.run();
  }

  function insertSymbol(sym: string) {
    editorRef.current?.trigger?.("keyboard", "type", { text: sym });
  }

  function handleDownload() {
    const ext = SUPPORTED_LANGUAGES[language].extension;
    const safeName = (title.trim() || "program").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleShare() {
    if (!activeSnippetId) {
      await handleSave(false);
    }
    const id = activeSnippetId ?? snippets[0]?.id ?? "draft";
    const supabase = createBrowserSupabase();
    if (supabase && !id.startsWith("snip-")) {
      await supabase.from("code_snippets").update({ is_public: true }).eq("id", id);
    }
    const url = absoluteUrl(`/playground?snippet=${encodeURIComponent(id)}`);
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setSaveMessage("Public link copied");
    } catch {
      setSaveMessage("Public link ready");
    }
  }

  async function handleDeleteSnippet(id: string) {
    setSnippets((prev) => {
      const next = prev.filter((s) => s.id !== id);
      try {
        localStorage.setItem(LOCAL_SNIPPETS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (activeSnippetId === id) setActiveSnippetId(null);
    const supabase = createBrowserSupabase();
    if (supabase && !id.startsWith("snip-")) {
      await supabase.from("code_snippets").delete().eq("id", id);
    }
  }

  function handleCheckOutput() {
    if (expectedOutput === undefined) return;
    const actual = (result?.stdout ?? "").trimEnd();
    const expected = expectedOutput.trimEnd();
    setOutputCheck(actual === expected ? "match" : "mismatch");
  }

  const filteredSnippets = useMemo(() => {
    return snippets.filter((s) => {
      if (snippetLangFilter !== "all" && s.language !== snippetLangFilter) return false;
      if (snippetSearch.trim() && !s.title.toLowerCase().includes(snippetSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [snippets, snippetLangFilter, snippetSearch]);

  const errorText = [result?.compile_output, result?.stderr].filter(Boolean).join("\n");

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-clarity-sm">
        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <button
              type="button"
              onClick={() => setShowMyCode((v) => !v)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                showMyCode
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-tinted text-text"
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              My Code ({snippets.length})
            </button>
          )}

          <input
            type="text"
            aria-label="Snippet title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-40 rounded-full border border-border bg-bg px-3.5 py-1.5 text-xs font-medium text-text sm:w-52"
          />

          <select
            aria-label="Programming language"
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as CodeLanguage)}
            className="rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-medium text-text"
          >
            {LANGUAGE_LIST.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Editor font size"
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value as FontSizePreset)}
            className="rounded-full border border-border bg-bg px-2.5 py-1.5 text-xs text-text-muted"
          >
            <option value="small">Font S</option>
            <option value="medium">Font M</option>
            <option value="large">Font L</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {language === "python" && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-tinted px-3 py-1.5 text-xs text-text">
              <input
                type="checkbox"
                checked={pythonInBrowser}
                onChange={(e) => setPythonInBrowser(e.target.checked)}
                className="h-3.5 w-3.5"
              />
              <span>{pythonInBrowser ? "Run in browser (offline)" : "Run on server"}</span>
            </label>
          )}

          <button
            type="button"
            onClick={handleFormat}
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Format
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => handleSave(false)}
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface-tinted px-3 py-1.5 text-xs font-medium text-text hover:border-border-strong"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>

          {!compact && (
            <>
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text"
              >
                Save as new
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Share
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download source file"
            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {SUPPORTED_LANGUAGES[language].extension}
          </button>

          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-5 py-1.5 text-xs font-medium text-accent-text hover:bg-accent-hover disabled:opacity-60"
          >
            {running ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent-text/40 border-t-accent-text" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {running ? "Running" : "Run"}
          </button>
        </div>
      </div>

      {(saveMessage || shareUrl) && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft px-4 py-2 text-xs text-text"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            {saveMessage}
          </span>
          {shareUrl && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-accent">
              <Copy className="h-3 w-3" aria-hidden="true" />
              {shareUrl}
            </span>
          )}
        </div>
      )}

      {/* Main Grid: My Code Sidebar (optional) + Editor + Input/Output/Errors */}
      <div className="grid gap-4 lg:grid-cols-12">
        {showMyCode && !compact && (
          <aside className="rounded-2xl border border-border bg-surface p-4 shadow-clarity-sm lg:col-span-3">
            <h2 className="font-heading text-lg font-semibold text-text">My Code</h2>
            <div className="mt-3 space-y-2">
              <input
                type="search"
                aria-label="Search saved snippets"
                value={snippetSearch}
                onChange={(e) => setSnippetSearch(e.target.value)}
                placeholder="Search snippets…"
                className="w-full rounded-xl border border-border bg-bg px-3 py-1.5 text-xs text-text"
              />
              <select
                aria-label="Filter snippets by language"
                value={snippetLangFilter}
                onChange={(e) => setSnippetLangFilter(e.target.value as CodeLanguage | "all")}
                className="w-full rounded-xl border border-border bg-bg px-3 py-1.5 text-xs text-text"
              >
                <option value="all">All languages</option>
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto">
              {filteredSnippets.length === 0 ? (
                <li className="py-4 text-center text-xs text-text-muted">
                  No saved snippets yet.
                </li>
              ) : (
                filteredSnippets.map((s) => (
                  <li
                    key={s.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      activeSnippetId === s.id
                        ? "border-accent bg-accent-soft"
                        : "border-border bg-surface-tinted/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSnippetId(s.id);
                        setTitle(s.title);
                        setLanguage(s.language);
                        setCode(s.source_code);
                        setStdin(s.stdin);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-medium text-text">{s.title}</p>
                      <p className="font-mono text-[10px] uppercase text-text-muted">
                        {s.language}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnippet(s.id)}
                      aria-label={`Delete ${s.title}`}
                      className="text-text-muted hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </aside>
        )}

        {/* Editor Column */}
        <div
          className={`space-y-2 ${
            showMyCode && !compact ? "lg:col-span-5" : "lg:col-span-7"
          }`}
        >
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-clarity-sm">
            <MonacoEditor
              height={compact ? "20rem" : "26rem"}
              language={SUPPORTED_LANGUAGES[language].monacoLanguage}
              value={code}
              theme="vs"
              onChange={(val) => setCode(val ?? "")}
              onMount={(editor) => {
                editorRef.current = editor as unknown as typeof editorRef.current;
              }}
              options={{
                fontSize: FONT_SIZES[fontSize],
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                wordWrap: "on",
                lineNumbers: "on",
              }}
            />
          </div>

          {/* Mobile Symbol Helper Row */}
          <div
            aria-label="Mobile symbol helper"
            className="flex gap-1.5 overflow-x-auto rounded-xl border border-border bg-surface-tinted p-2 md:hidden"
          >
            {MOBILE_SYMBOLS.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => insertSymbol(sym)}
                className="min-w-8 shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs font-medium text-text"
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        {/* Right Panel: Input / Output / Errors */}
        <div
          className={`flex flex-col rounded-2xl border border-border bg-surface p-4 shadow-clarity-sm ${
            showMyCode && !compact ? "lg:col-span-4" : "lg:col-span-5"
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div role="tablist" aria-label="Execution panels" className="flex gap-1.5">
              {(["input", "output", "errors"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={rightTab === tab}
                  onClick={() => setRightTab(tab)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    rightTab === tab
                      ? "bg-accent text-accent-text"
                      : "bg-surface-tinted text-text-muted hover:text-text"
                  }`}
                >
                  {tab === "input" ? "Input (stdin)" : tab}
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] text-text-muted">{runStatusLabel}</span>
          </div>

          <div className="mt-3 flex-1">
            {rightTab === "input" && (
              <textarea
                aria-label="Standard input (stdin)"
                rows={10}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Enter custom stdin input here…"
                className="h-full min-h-[14rem] w-full rounded-xl border border-border bg-bg p-3 font-mono text-xs text-text"
              />
            )}

            {rightTab === "output" && (
              <div className="space-y-3">
                <pre className="min-h-[12rem] overflow-auto rounded-xl border border-border bg-surface-tinted p-3 font-mono text-xs text-text">
                  {result?.stdout ? result.stdout : "Run your code to see output here."}
                </pre>

                {result && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
                    <span>Status: {result.status}</span>
                    <span>
                      {result.time ? `Time: ${result.time}s` : ""}{" "}
                      {result.memory ? `· Mem: ${Math.round(result.memory / 1024)} MB` : ""}
                    </span>
                  </div>
                )}

                {expectedOutput !== undefined && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={handleCheckOutput}
                      className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-soft px-4 py-1.5 text-xs font-medium text-accent hover:bg-accent hover:text-accent-text"
                    >
                      <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Check output
                    </button>

                    {outputCheck === "match" && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-success">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Match — your output matches the expected result.
                      </p>
                    )}

                    {outputCheck === "mismatch" && (
                      <div className="space-y-1 rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs">
                        <p className="flex items-center gap-1.5 font-medium text-danger">
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Mismatch
                        </p>
                        <p className="font-mono text-[11px] text-text">
                          Expected: {expectedOutput}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {rightTab === "errors" && (
              <pre className="min-h-[14rem] overflow-auto rounded-xl border border-border bg-danger-soft/40 p-3 font-mono text-xs text-danger">
                {errorText || "No compile or runtime errors."}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
