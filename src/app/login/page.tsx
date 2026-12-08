import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  const isDemoMode =
    process.env.DEMO_MODE === "true" && process.env.NODE_ENV !== "production";

  const demoAccounts = isDemoMode
    ? [
        {
          label: "Use student demo",
          tab: "student" as const,
          email: "student.demo@example.com",
          password: "Student@Demo2026",
        },
        {
          label: "Use faculty demo",
          tab: "admin" as const,
          email: "faculty.demo@example.com",
          password: "Faculty@Demo2026",
        },
        {
          label: "Use admin demo",
          tab: "admin" as const,
          email: "admin.demo@example.com",
          password: "Admin@Demo2026",
        },
      ]
    : undefined;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading sign-in form…" />}>
          <LoginForm demoAccounts={demoAccounts} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
