import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FullPaperViewer } from "@/components/paper/full-paper-viewer";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getFullPaperById } from "@/lib/data/study-repository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await getFullPaperById(id);
  return {
    title: data ? `${data.paper.title} — Full Paper` : "Full Paper",
  };
}

async function PaperContent({ id }: { id: string }) {
  const data = await getFullPaperById(id);
  if (!data) {
    notFound();
  }
  return <FullPaperViewer data={data} />;
}

export default async function FullPaperPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<LoadingState message="Formatting university question paper…" />}>
          <PaperContent id={id} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
