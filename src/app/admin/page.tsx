import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminWorkspace } from "@/components/admin/admin-workspace";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import {
  getBranches,
  getCurrentProfile,
  getSubjectsWithCounts,
} from "@/lib/data/study-repository";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ReportItem, UploadQueueItem } from "@/lib/types";

export const metadata: Metadata = {
  title: "Admin Panel",
};

const SAMPLE_PREVIEW_UPLOADS: UploadQueueItem[] = [
  {
    id: "sample-q-1",
    uploaded_by: "cr-comp-sem4",
    branch_id: "22222222-0001-4000-8000-000000000001",
    semester: 4,
    subject_id: "33333333-0002-4000-8000-000000000002",
    title: "DBMS — End-Sem Dec 2023",
    year: 2023,
    exam_type: "end-sem",
    marks: 70,
    unit_ids: [],
    source_credit: "CR Computer Sem 4",
    file_url: "/api/sample-pdf/dbms-2024-end-sem",
    notes: "Clean scan covering Units 1-4.",
    status: "pending",
    review_note: null,
    created_at: "2026-12-03T10:00:00Z",
    subject_name: "Database Management Systems",
    branch_name: "Computer Engineering",
  },
];

const SAMPLE_PREVIEW_REPORTS: ReportItem[] = [
  {
    id: "sample-r-1",
    reporter_id: null,
    paper_id: "77777777-0004-4000-8000-000000000004",
    subject_name: "Operating Systems",
    reason: "Incorrect year or exam type label",
    details: "Page 1 header reads Nov 2022 Re-exam; please verify pattern tag.",
    contact_email: null,
    status: "open",
    created_at: "2026-12-02T14:00:00Z",
    paper_title: "Operating Systems — Re-Exam Nov 2022",
  },
];

async function AdminContent() {
  const [branches, subjects, { profile, isConfigured }] = await Promise.all([
    getBranches(),
    getSubjectsWithCounts(),
    getCurrentProfile(),
  ]);

  let uploads: UploadQueueItem[] = isConfigured ? [] : SAMPLE_PREVIEW_UPLOADS;
  let reports: ReportItem[] = isConfigured ? [] : SAMPLE_PREVIEW_REPORTS;

  const supabase = await createServerSupabase();
  if (supabase && profile?.role === "admin") {
    const [{ data: qData }, { data: rData }] = await Promise.all([
      supabase
        .from("uploads_queue")
        .select("*, subject:subjects(name), branch:branches(name)")
        .order("created_at", { ascending: false }),
      supabase
        .from("reports")
        .select("*, paper:papers(title)")
        .order("created_at", { ascending: false }),
    ]);

    uploads = ((qData ?? []) as Array<UploadQueueItem & { subject?: { name: string }; branch?: { name: string } }>).map(
      (u) => ({
        ...u,
        subject_name: u.subject?.name,
        branch_name: u.branch?.name,
      })
    );
    reports = ((rData ?? []) as Array<ReportItem & { paper?: { title: string } }>).map((r) => ({
      ...r,
      paper_title: r.paper?.title,
    }));
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar />
      <div className="min-w-0 flex-1">
        <AdminWorkspace
          branches={branches}
          subjects={subjects}
          initialUploads={uploads}
          initialReports={reports}
          profile={profile}
        />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading admin moderation desk…" />}>
          <AdminContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
