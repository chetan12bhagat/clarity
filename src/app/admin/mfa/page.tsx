import type { Metadata } from "next";
import { AdminMfaEnroll } from "@/components/auth/admin-mfa-enroll";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Admin MFA Setup",
};

export default function AdminMfaPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="app" />
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <AdminMfaEnroll />
      </main>
      <SiteFooter />
    </div>
  );
}
