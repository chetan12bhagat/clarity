import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { EmptyState, LoadingState } from "@/components/ui/state-blocks";
import { getCurrentProfile } from "@/lib/data/study-repository";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin — Audit Log",
};

interface AuditRow {
  id: string;
  action: string;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
}

async function AuditContent() {
  const { profile } = await getCurrentProfile();
  let logs: AuditRow[] = [];

  const supabase = await createServerSupabase();
  if (supabase && profile?.role === "admin") {
    const { data } = await supabase
      .from("audit_logs")
      .select("id, action, ip, user_agent, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    logs = (data as AuditRow[]) ?? [];
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar />
      <div className="min-w-0 flex-1 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">Security</p>
          <h1 className="mt-1.5 font-heading text-3xl font-semibold text-text">Audit log</h1>
          <p className="mt-1 text-sm text-text-muted">
            Records admin logins, failed sign-ins, role changes, and admin creations.
          </p>
        </div>

        {logs.length === 0 ? (
          <EmptyState
            title="No audit events recorded yet"
            description="Sign-in attempts, role promotions, and admin invites will appear here once Supabase is connected."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-clarity-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-tinted text-xs uppercase text-text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Action</th>
                  <th scope="col" className="px-4 py-3">IP</th>
                  <th scope="col" className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-mono text-xs text-text">{row.action}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">{row.ip ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminAuditPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading audit log…" />}>
          <AuditContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
