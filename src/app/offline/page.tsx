import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Offline mode</p>
        <h1 className="mt-2 font-heading text-3xl font-medium text-text">
          You&apos;re offline right now
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          Pages you haven&apos;t visited yet need an internet connection, but any PDFs you saved
          offline are ready in your offline library.
        </p>
        <Link
          href="/saved"
          className="mt-6 rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-accent-text hover:bg-accent-hover"
        >
          Open offline library
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
