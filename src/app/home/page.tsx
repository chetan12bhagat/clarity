
import { Suspense } from "react";
import type { Metadata } from "next";
import { HomeDashboard } from "@/components/home/home-dashboard";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import {
  getBranches,
  getCurrentProfile,
  getSubjectsWithCounts,
} from "@/lib/data/study-repository";

export const metadata: Metadata = {
  title: "Home",
};

async function HomeContent() {
  const [branches, subjects, { profile }] = await Promise.all([
    getBranches(),
    getSubjectsWithCounts(),
    getCurrentProfile(),
  ]);

  return <HomeDashboard branches={branches} subjects={subjects} profile={profile} />;
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading your saved branch and subjects…" />}>
          <HomeContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
