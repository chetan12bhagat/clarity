import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { UsersManager, type AdminUserRow } from "@/components/admin/users-manager";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LoadingState } from "@/components/ui/state-blocks";
import { getCurrentProfile } from "@/lib/data/study-repository";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin — Users & Roles",
};

const PREVIEW_USERS: AdminUserRow[] = [
  {
    id: "preview-admin-1",
    full_name: "Dr. Meera Kulkarni",
    email: "admin@college.edu",
    role: "admin",
    branch_name: "Computer Engineering",
    created_at: "2026-08-01T10:00:00Z",
    is_active: true,
  },
  {
    id: "preview-student-1",
    full_name: "Aarav Deshmukh",
    email: "aarav@college.edu",
    role: "student",
    branch_name: "Computer Engineering",
    created_at: "2026-09-12T10:00:00Z",
    is_active: true,
  },
];

async function AdminUsersContent() {
  const { profile } = await getCurrentProfile();
  let users: AdminUserRow[] = PREVIEW_USERS;

  const supabase = await createServerSupabase();
  if (supabase && profile?.role === "admin") {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at, is_active, branch:branches(name)")
      .order("created_at", { ascending: false });

    if (data) {
      users = (
        data as Array<{
          id: string;
          full_name: string | null;
          email: string | null;
          role: "student" | "contributor" | "admin";
          created_at: string;
          is_active: boolean | null;
          branch?: { name?: string } | Array<{ name?: string }> | null;
        }>
      ).map((u) => {
        const branchName = Array.isArray(u.branch) ? u.branch[0]?.name : u.branch?.name;
        return {
          id: u.id,
          full_name: u.full_name,
          email: u.email,
          role: u.role,
          branch_name: branchName ?? null,
          created_at: u.created_at,
          is_active: u.is_active ?? true,
        };
      });
    }
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar lastSignIn={null} />
      <div className="min-w-0 flex-1">
        <UsersManager initialUsers={users} currentUserId={profile?.id ?? null} />
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="mx-auto w-full max-w-[var(--container-max)] flex-1 px-4 py-10 sm:px-6">
        <Suspense fallback={<LoadingState message="Loading users and roles…" />}>
          <AdminUsersContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
