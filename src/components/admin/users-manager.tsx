"use client";

import React, { useRef, useState } from "react";
import { Mail, ShieldPlus, UserCheck, UserX } from "lucide-react";
import { ErrorState } from "@/components/ui/state-blocks";
import type { UserRole } from "@/lib/types";

export interface AdminUserRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  branch_name: string | null;
  created_at: string;
  is_active: boolean;
}

export function UsersManager({
  initialUsers,
  currentUserId,
}: {
  initialUsers: AdminUserRow[];
  currentUserId: string | null;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [inviteEmail, setInviteEmail] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const [pendingAction, setPendingAction] = useState<{
    label: string;
    run: () => Promise<void>;
  } | null>(null);

  async function callAdminApi(payload: Record<string, unknown>) {
    setError(null);
    setStatusMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Action failed.");
      return false;
    }
    return true;
  }

  function askConfirm(label: string, run: () => Promise<void>) {
    setPendingAction({ label, run });
    confirmDialogRef.current?.showModal();
  }

  async function handleInviteAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const ok = await callAdminApi({
      action: "invite_admin",
      email: inviteEmail.trim(),
    });
    if (ok) {
      setStatusMsg(`Admin invite sent to ${inviteEmail.trim()}.`);
      setInviteEmail("");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Users &amp; roles
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-semibold text-text">
          Manage students, contributors, and admins
        </h1>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-text"
        >
          {statusMsg}
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not update user"
          description={error}
          fixHint="Admins cannot demote themselves or remove the last remaining admin."
        />
      )}

      {/* Invite new admin */}
      <form
        onSubmit={handleInviteAdmin}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-clarity-sm sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label htmlFor="invite-admin-email" className="block text-xs font-medium text-text-muted">
            Invite a new administrator (sends invite email)
          </label>
          <input
            id="invite-admin-email"
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="faculty@college.edu"
            className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-text"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-xs font-medium text-accent-text hover:bg-accent-hover"
        >
          <ShieldPlus className="h-4 w-4" aria-hidden="true" />
          Add admin
        </button>
      </form>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-clarity-sm">
        <table className="w-full text-left text-sm">
          <caption className="visually-hidden">Registered Clarity users and roles</caption>
          <thead className="border-b border-border bg-surface-tinted text-xs uppercase text-text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Name</th>
              <th scope="col" className="px-4 py-3">Email</th>
              <th scope="col" className="px-4 py-3">Role</th>
              <th scope="col" className="px-4 py-3">Branch</th>
              <th scope="col" className="px-4 py-3">Joined</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => {
              const isSelf = currentUserId === u.id;
              return (
                <tr key={u.id} className="hover:bg-surface-tinted/40">
                  <td className="px-4 py-3 font-medium text-text">
                    {u.full_name ?? "Student"}
                    {isSelf && (
                      <span className="ml-1.5 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] text-accent">
                        You
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-text-muted">{u.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 font-mono text-xs capitalize text-text">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-muted">{u.branch_name ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-text-muted">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.is_active
                          ? "bg-success-soft text-success"
                          : "bg-danger-soft text-danger"
                      }`}
                    >
                      {u.is_active ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {u.role === "student" && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await callAdminApi({
                              action: "change_role",
                              targetUserId: u.id,
                              newRole: "contributor",
                            });
                            if (ok) {
                              setUsers((prev) =>
                                prev.map((row) =>
                                  row.id === u.id ? { ...row, role: "contributor" } : row
                                )
                              );
                              setStatusMsg(`Promoted ${u.email} to contributor.`);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-text hover:bg-surface-tinted"
                        >
                          <UserCheck className="h-3 w-3" aria-hidden="true" />
                          Promote CR
                        </button>
                      )}

                      {u.email && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await callAdminApi({
                              action: "reset_password",
                              email: u.email,
                            });
                            if (ok) setStatusMsg(`Password reset email sent to ${u.email}.`);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-text-muted hover:text-text"
                        >
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          Reset PW
                        </button>
                      )}

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm(
                              `${u.is_active ? "Deactivate" : "Reactivate"} ${u.email ?? "this account"}?`,
                              async () => {
                                const ok = await callAdminApi({
                                  action: "toggle_active",
                                  targetUserId: u.id,
                                  isActive: !u.is_active,
                                });
                                if (ok) {
                                  setUsers((prev) =>
                                    prev.map((row) =>
                                      row.id === u.id ? { ...row, is_active: !u.is_active } : row
                                    )
                                  );
                                  setStatusMsg(
                                    `${u.email} ${u.is_active ? "deactivated" : "reactivated"}.`
                                  );
                                }
                              }
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-danger/30 px-2.5 py-1 text-xs text-danger hover:bg-danger-soft"
                        >
                          <UserX className="h-3 w-3" aria-hidden="true" />
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Confirmation Dialog */}
      <dialog ref={confirmDialogRef} className="clarity-dialog">
        <div className="p-6">
          <h2 className="font-heading text-xl font-semibold text-text">Confirm action</h2>
          <p className="mt-2 text-sm text-text-muted">{pendingAction?.label}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => confirmDialogRef.current?.close()}
              className="rounded-full border border-border px-4 py-2 text-xs font-medium text-text"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                confirmDialogRef.current?.close();
                await pendingAction?.run();
              }}
              className="rounded-full bg-accent px-5 py-2 text-xs font-medium text-accent-text"
            >
              Confirm
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
