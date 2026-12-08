import { Suspense } from "react";
import type { Metadata } from "next";
import { CodeWorkspace } from "@/components/playground/code-workspace";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { createServerSupabase } from "@/lib/supabase/server";
import type { CodeSnippet } from "@/lib/types";

export const metadata: Metadata = {
  title: "Code Playground",
};

async function PlaygroundContent() {
  let snippets: CodeSnippet[] = [];
  const supabase = await createServerSupabase();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("code_snippets")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });
      snippets = (data as CodeSnippet[]) ?? [];
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Code Playground
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-semibold text-text sm:text-4xl">
          Write, run, and save lab programs
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Supports C, C++, Java, Python 3 (server or offline browser), and JavaScript. Press{" "}
          <kbd className="rounded border border-border bg-surface-tinted px-1.5 py-0.5 font-mono text-xs">
            Ctrl/Cmd + Enter
          </kbd>{" "}
          to run.
        </p>
      </div>

      <CodeWorkspace initialSnippets={snippets} />
    </div>
  );
}

export default function PlaygroundPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading code playground…" />}>
          <PlaygroundContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
