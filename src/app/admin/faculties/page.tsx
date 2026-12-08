import type { Metadata } from "next";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AIHER_FACULTIES, AIHER_INSTITUTES, AIHER_PROGRAMMES } from "@/lib/aiher-data";

export const metadata: Metadata = {
  title: "Admin — Faculties & Programmes",
};

export default function AdminFacultiesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <AdminSidebar />
          <div className="min-w-0 flex-1 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                AIHER Structure
              </p>
              <h1 className="mt-1.5 font-heading text-3xl font-semibold text-text">
                Faculties and programmes
              </h1>
              <p className="mt-1 text-sm text-text-muted">
                Faculty admins manage content within their assigned faculty; full admins manage all
                8 AIHER faculties.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {AIHER_FACULTIES.map((fac) => {
                const insts = AIHER_INSTITUTES.filter((i) => i.faculty_id === fac.id);
                const progs = AIHER_PROGRAMMES.filter((p) => p.faculty_id === fac.id);
                return (
                  <article
                    key={fac.id}
                    className="rounded-2xl border border-border bg-surface p-5 shadow-clarity-sm"
                  >
                    <p className="font-mono text-xs font-semibold text-accent">{fac.short_name}</p>
                    <h2 className="mt-1 font-heading text-xl font-semibold text-text">
                      {fac.name}
                    </h2>
                    <p className="mt-2 text-xs text-text-muted">
                      Institutes: {insts.map((i) => i.short_name).join(", ") || "—"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {progs.map((p) => (
                        <span
                          key={p.id}
                          className="rounded-full bg-surface-tinted px-2.5 py-0.5 text-xs font-medium text-text"
                        >
                          {p.name} ({p.term_type === "professional_year" ? "Prof. Year" : "Sem"})
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
