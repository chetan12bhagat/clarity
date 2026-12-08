import { Suspense } from "react";
import type { Metadata } from "next";
import { BrowseDirectory } from "@/components/browse/browse-directory";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getBranches, getSubjectsWithCounts } from "@/lib/data/study-repository";

export const metadata: Metadata = {
  title: "Browse Subjects",
};

async function BrowseContent() {
  const [branches, subjects] = await Promise.all([getBranches(), getSubjectsWithCounts()]);
  return <BrowseDirectory branches={branches} subjects={subjects} />;
}

export default function BrowsePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading branches and subjects…" />}>
          <BrowseContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
