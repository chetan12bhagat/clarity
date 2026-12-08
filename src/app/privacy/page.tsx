import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="mx-auto max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="font-heading text-3xl font-medium text-text">Privacy Policy</h1>
        <p className="mt-4 text-sm leading-relaxed text-text-muted">
          Clarity stores only what is needed to keep your branch, semester, bookmarks, personal
          notes, and unit progress synced across sessions. We never sell student data or show ads.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-text-muted">
          Offline PDFs and low-data mode preferences stay on your device via browser Cache Storage
          and localStorage. You can request account deletion anytime via{" "}
          <a href="mailto:clarity-desk@college.edu" className="text-accent underline">
            clarity-desk@college.edu
          </a>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
