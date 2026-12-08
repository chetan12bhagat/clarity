import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Community Guidelines" };

export default function GuidelinesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="mx-auto max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="font-heading text-3xl font-medium text-text">Community Guidelines</h1>
        <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-relaxed text-text-muted">
          <li>Tag every upload with the exact branch, semester, subject code, year, and exam type.</li>
          <li>Credit the official exam archive or department lab manual when uploading papers.</li>
          <li>Do not upload copyrighted textbook scans or unreadable blurry photos.</li>
          <li>Report any misfiled or corrupted PDF so admins can fix or remove it quickly.</li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
