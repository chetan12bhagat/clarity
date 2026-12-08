import { Suspense } from "react";
import type { Metadata } from "next";
import { PaperGenerator } from "@/components/paper/paper-generator";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getBranches, getSubjectsWithCounts } from "@/lib/data/study-repository";
import { SEED_SYLLABUS_VERSIONS, SEED_TOPICS, SEED_UNITS } from "@/lib/seed-data";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = {
  title: "Full Paper Generator",
};

async function GenerateContent() {
  const [branches, subjects] = await Promise.all([getBranches(), getSubjectsWithCounts()]);
  const unitsBySubject: Record<string, Unit[]> = {};

  for (const subj of subjects) {
    const version =
      SEED_SYLLABUS_VERSIONS.find((v) => v.subject_id === subj.id && v.is_default) ??
      SEED_SYLLABUS_VERSIONS.find((v) => v.subject_id === subj.id);
    if (version) {
      unitsBySubject[subj.id] = SEED_UNITS.filter((u) => u.syllabus_version_id === version.id).map(
        (u) => ({
          ...u,
          topics: SEED_TOPICS.filter((t) => t.unit_id === u.id),
        })
      );
    }
  }

  return (
    <PaperGenerator
      branches={branches}
      subjects={subjects}
      unitsBySubject={unitsBySubject}
    />
  );
}

export default function GeneratePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading syllabus units for generator…" />}>
          <GenerateContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
