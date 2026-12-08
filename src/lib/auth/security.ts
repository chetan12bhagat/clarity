import { createClient } from "@supabase/supabase-js";
import type { UserRole } from "@/lib/types";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const failureBuckets = new Map<string, number[]>();

export function sanitizeRegistrationRole(_clientRole?: unknown): "student" {
  void _clientRole;
  return "student";
}

export function checkLoginRateLimit(
  email: string,
  ip: string
): { allowed: boolean; retryAfterMinutes: number } {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const keys = [`email:${email.toLowerCase()}`, `ip:${ip}`];

  for (const key of keys) {
    const recent = (failureBuckets.get(key) ?? []).filter((t) => t > cutoff);
    failureBuckets.set(key, recent);
    if (recent.length >= MAX_ATTEMPTS) {
      const oldest = recent[0] ?? now;
      const retryAfterMinutes = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 60000));
      return { allowed: false, retryAfterMinutes };
    }
  }
  return { allowed: true, retryAfterMinutes: 0 };
}

export function recordFailedLogin(email: string, ip: string): void {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  for (const key of [`email:${email.toLowerCase()}`, `ip:${ip}`]) {
    const recent = (failureBuckets.get(key) ?? []).filter((t) => t > cutoff);
    recent.push(now);
    failureBuckets.set(key, recent);
  }
}

export function clearLoginFailures(email: string, ip: string): void {
  failureBuckets.delete(`email:${email.toLowerCase()}`);
  failureBuckets.delete(`ip:${ip}`);
}

export function resetRateLimiterForTests(): void {
  failureBuckets.clear();
}

export function shouldBypassMfaForDemo(email: string | null | undefined): boolean {
  if (process.env.DEMO_MODE !== "true") return false;
  if (process.env.NODE_ENV === "production") return false;
  if (!email) return false;
  return email.toLowerCase().endsWith(".demo@example.com");
}

export function checkAdminAccess(params: {
  role: UserRole | null | undefined;
  isActive?: boolean;
  mfaEnrolled: boolean;
  email?: string | null;
}): { allowed: boolean; redirectTo?: string; reason?: string } {
  if ((params.role !== "admin" && params.role !== "faculty_admin") || params.isActive === false) {
    return {
      allowed: false,
      redirectTo: "/home?notice=no-access",
      reason: "Admin role required.",
    };
  }
  if (!params.mfaEnrolled && !shouldBypassMfaForDemo(params.email)) {
    return {
      allowed: false,
      redirectTo: "/admin/mfa",
      reason: "Admin MFA enrollment required.",
    };
  }
  return { allowed: true };
}

export async function writeAuditLog(entry: {
  userId?: string | null;
  action: "login_success" | "login_failed" | "role_changed" | "admin_created";
  ip?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return;

  try {
    const adminClient = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await adminClient.from("audit_logs").insert({
      user_id: entry.userId ?? null,
      action: entry.action,
      ip: entry.ip ?? null,
      user_agent: entry.userAgent ?? null,
      metadata: entry.metadata ?? {},
    });
  } catch {
    // Do not block auth flow if audit log write fails
  }
}
