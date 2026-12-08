"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, WifiOff, X, Zap } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { isEngineeringProgramme } from "@/lib/aiher-data";
import { BrandLogo } from "./brand-logo";
import { usePreferences } from "./preferences-provider";

interface SiteHeaderProps {
  variant?: "landing" | "app";
  userRole?: "student" | "contributor" | "admin" | null;
  userEmail?: string | null;
}

export function SiteHeader({ variant = "app", userRole, userEmail }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lowData, toggleLowData, isOnline, studyState } = usePreferences();
  const showCodeLink = isEngineeringProgramme(studyState.programmeId);

  async function handleSignOut() {
    const supabase = createBrowserSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  }

  const isLanding = variant === "landing" || pathname === "/";

  const landingLinks = [
    { href: "#how-it-works", label: "How it works" },
    { href: "/browse", label: "Browse" },
    { href: "#features", label: "Features" },
    { href: "#trust", label: "Trust" },
  ];

  const appLinks = [
    { href: "/home", label: "Home" },
    { href: "/browse", label: "Browse" },
    { href: "/search", label: "Search" },
    ...(showCodeLink ? [{ href: "/playground", label: "Code" }] : []),
    { href: "/saved", label: "Bookmarks" },
    { href: "/upload", label: "Upload" },
    { href: "/admin", label: "Admin" },
  ];

  const navLinks = isLanding ? landingLinks : appLinks;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/92 backdrop-blur-md">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-border bg-accent-soft px-4 py-1.5 text-xs font-medium text-accent"
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>You are offline. Saved PDFs remain available in your offline library.</span>
        </div>
      )}

      <div className="mx-auto flex max-w-[var(--container-max)] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href={isLanding ? "/" : "/home"}
            className="flex items-center gap-3 transition-opacity hover:opacity-85"
          >
            <BrandLogo size="header" />
            <span aria-hidden="true" className="h-5 w-px bg-border-strong" />
            <span className="font-heading text-2xl font-medium tracking-tight text-accent">
              Clarity
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            {navLinks.map((item) => {
              const active = !item.href.startsWith("#") && pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm transition-colors ${
                    active
                      ? "font-medium text-accent"
                      : "text-text-muted hover:text-text"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {!isLanding && (
            <button
              type="button"
              onClick={toggleLowData}
              aria-pressed={lowData}
              title="Low-data mode defers heavy PDF embeds and animations"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                lowData
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface text-text-muted hover:border-border-strong hover:text-text"
              }`}
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{lowData ? "Low-data on" : "Low-data"}</span>
            </button>
          )}

          {isLanding ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-text-muted transition-colors hover:text-text"
              >
                Sign in
              </Link>
              <Link
                href="/login?mode=signup"
                className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover"
              >
                Join free
              </Link>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              {userEmail ? (
                <>
                  <Link
                    href="/onboarding"
                    className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-border-strong hover:text-text"
                  >
                    {userRole ? `${userRole} · ` : ""}Preferences
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-tinted px-3 py-1.5 text-xs font-medium text-text hover:border-border-strong"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  className="rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover"
                >
                  Sign in
                </Link>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="border-t border-border bg-surface px-4 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-text hover:bg-surface-tinted"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="mt-2 flex gap-2 border-t border-border pt-3">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-full border border-border px-4 py-2 text-center text-sm font-medium text-text"
              >
                Sign in
              </Link>
              <Link
                href="/login?mode=signup"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-full bg-accent px-4 py-2 text-center text-sm font-medium text-accent-text"
              >
                Join free
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
