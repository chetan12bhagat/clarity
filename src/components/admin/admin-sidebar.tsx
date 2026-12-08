"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin#queue-heading", label: "Uploads review" },
  { href: "/generate", label: "Papers & Generator" },
  { href: "/admin#curriculum-heading", label: "Subjects and syllabus" },
  { href: "/admin/faculties", label: "Faculties and programmes" },
  { href: "/admin/users", label: "Users and roles" },
  { href: "/admin#reports-heading", label: "Reports" },
  { href: "/admin/audit", label: "Audit log" },
];

export function AdminSidebar({ lastSignIn }: { lastSignIn?: string | null }) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Admin navigation"
      className="rounded-2xl border border-border bg-surface p-4 shadow-clarity-sm lg:w-60 lg:shrink-0"
    >
      <p className="px-3 text-xs font-semibold uppercase tracking-widest text-accent">
        Admin Console
      </p>
      <nav className="mt-3 flex flex-wrap gap-1 lg:flex-col">
        {ADMIN_LINKS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? "bg-accent text-accent-text"
                  : "text-text-muted hover:bg-surface-tinted hover:text-text"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-4 border-t border-border px-3 pt-3 text-[11px] text-text-muted">
        <p className="font-medium text-text">Last sign-in</p>
        <p className="mt-0.5">
          {lastSignIn ? new Date(lastSignIn).toLocaleString() : "Current session"}
        </p>
      </div>
    </aside>
  );
}
