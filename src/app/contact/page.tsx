import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />
      <main id="main-content" className="mx-auto max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="font-heading text-3xl font-medium text-text">Contact</h1>
        <p className="mt-4 text-sm leading-relaxed text-text-muted">
          Need to add a new engineering branch, request contributor (CR) upload access, or reach the
          faculty archive desk?
        </p>
        <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-clarity-sm">
          <p className="text-sm font-medium text-text">Academic &amp; Takedown Desk</p>
          <p className="mt-1 text-sm text-text-muted">Email: clarity-desk@college.edu</p>
          <div className="mt-4">
            <Link
              href="/takedown"
              className="inline-flex rounded-full bg-accent px-5 py-2 text-xs font-medium text-accent-text hover:bg-accent-hover"
            >
              Submit wrong file / takedown request
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
