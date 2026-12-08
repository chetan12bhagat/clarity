import { Suspense } from "react";
import type { Metadata } from "next";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getBranches, getCurrentProfile } from "@/lib/data/study-repository";

export const metadata: Metadata = {
  title: "Study Preferences",
};

async function OnboardingContent() {
  const [branches, { profile }] = await Promise.all([getBranches(), getCurrentProfile()]);

  return (
    <OnboardingForm
      branches={branches}
      initialBranchId={profile?.branch_id}
      initialYear={profile?.year}
      initialSemester={profile?.semester}
      initialExamDate={profile?.exam_date}
      initialExamLabel={profile?.exam_label}
    />
  );
}

export default function OnboardingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading branches…" />}>
          <OnboardingContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
