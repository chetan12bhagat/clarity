import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TakedownForm } from "@/components/takedown-form";

export const metadata: Metadata = { title: "Report Wrong File / Takedown Request" };

export default function TakedownPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="mx-auto max-w-xl flex-1 px-4 py-12 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Moderation &amp; takedown desk
        </p>
        <h1 className="mt-2 font-heading text-3xl font-medium text-text">
          Report a wrong file or request takedown
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          You can also email{" "}
          <a href="mailto:clarity-desk@college.edu" className="text-accent underline">
            clarity-desk@college.edu
          </a>{" "}
          directly for urgent official archive takedowns.
        </p>
        <div className="mt-6">
          <TakedownForm />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
