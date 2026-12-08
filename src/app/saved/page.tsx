import { Suspense } from "react";
import type { Metadata } from "next";
import { SavedWorkspace } from "@/components/saved/saved-workspace";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getSubjectsWithCounts } from "@/lib/data/study-repository";
import { SEED_PAPERS, SEED_TOPICS } from "@/lib/seed-data";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Paper, Topic } from "@/lib/types";

export const metadata: Metadata = {
  title: "Bookmarks & Notes",
};

async function SavedContent() {
  const subjects = await getSubjectsWithCounts();
  let papers: Paper[] = SEED_PAPERS;
  let topics: Topic[] = SEED_TOPICS;

  const supabase = await createServerSupabase();
  if (supabase) {
    const [{ data: dbPapers }, { data: dbTopics }] = await Promise.all([
      supabase.from("papers").select("*").eq("status", "approved"),
      supabase.from("topics").select("*"),
    ]);
    if (dbPapers && dbPapers.length > 0) papers = dbPapers as Paper[];
    if (dbTopics && dbTopics.length > 0) topics = dbTopics as Topic[];
  }

  return <SavedWorkspace papers={papers} subjects={subjects} topics={topics} />;
}

export default function SavedPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading your bookmarks and notes…" />}>
          <SavedContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
