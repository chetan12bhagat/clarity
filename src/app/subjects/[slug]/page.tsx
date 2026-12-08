import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SubjectWorkspace } from "@/components/subject/subject-workspace";
import { LoadingState } from "@/components/ui/state-blocks";
import { getSubjectBySlug } from "@/lib/data/study-repository";
import { createServerSupabase } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getSubjectBySlug(slug);
  return {
    title: data ? `${data.subject.name} (${data.subject.code})` : "Subject",
  };
}

async function SubjectContent({ slug }: { slug: string }) {
  const data = await getSubjectBySlug(slug);
  if (!data) {
    notFound();
  }

  let completedUnitIds: string[] = [];
  let bookmarkedPaperIds: string[] = [];
  let bookmarkedTopicIds: string[] = [];

  const supabase = await createServerSupabase();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const [{ data: prog }, { data: bms }] = await Promise.all([
        supabase.from("progress").select("unit_id").eq("user_id", user.id).eq("done", true),
        supabase.from("bookmarks").select("paper_id, topic_id").eq("user_id", user.id),
      ]);
      completedUnitIds = (prog ?? []).map((p) => p.unit_id);
      bookmarkedPaperIds = (bms ?? [])
        .map((b) => b.paper_id)
        .filter((id): id is string => Boolean(id));
      bookmarkedTopicIds = (bms ?? [])
        .map((b) => b.topic_id)
        .filter((id): id is string => Boolean(id));
    }
  }

  return (
    <SubjectWorkspace
      data={data}
      initialCompletedUnitIds={completedUnitIds}
      initialBookmarkedPaperIds={bookmarkedPaperIds}
      initialBookmarkedTopicIds={bookmarkedTopicIds}
    />
  );
}

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading subject papers, syllabus, and practicals…" />}>
          <SubjectContent slug={slug} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
