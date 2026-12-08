import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { UploadForm } from "@/components/upload/upload-form";
import {
  getBranches,
  getCurrentProfile,
  getSubjectsWithCounts,
} from "@/lib/data/study-repository";

export const metadata: Metadata = {
  title: "Upload Paper",
};

async function UploadContent() {
  const [branches, subjects, { profile }] = await Promise.all([
    getBranches(),
    getSubjectsWithCounts(),
    getCurrentProfile(),
  ]);

  return <UploadForm branches={branches} subjects={subjects} profile={profile} />;
}

export default function UploadPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading upload workspace…" />}>
          <UploadContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
