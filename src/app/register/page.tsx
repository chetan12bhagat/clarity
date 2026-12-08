import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getBranches } from "@/lib/data/study-repository";

export const metadata: Metadata = {
  title: "Join Clarity free",
};

async function RegisterContent() {
  const branches = await getBranches();
  return <RegisterForm branches={branches} />;
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading student registration…" />}>
          <RegisterContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
