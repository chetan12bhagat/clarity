import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="mx-auto max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="font-heading text-3xl font-medium text-text">Terms of Use</h1>
        <p className="mt-4 text-sm leading-relaxed text-text-muted">
          Clarity is an academic study archive for engineering college students. Previous year
          question papers and syllabi are indexed for personal exam preparation and remain credited
          to their respective university exam cells, boards of studies, and contributors.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-text-muted">
          Contributors must only upload readable, accurately tagged academic papers or self-authored
          notes. Faculty or rights holders can request immediate removal through the Takedown
          Request page.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
