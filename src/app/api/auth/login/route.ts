import { NextRequest, NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordFailedLogin,
  shouldBypassMfaForDemo,
  writeAuditLog,
} from "@/lib/auth/security";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      tab?: "student" | "admin";
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const tab = body.tab === "admin" ? "admin" : "student";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter both your email and password." },
        { status: 400 }
      );
    }

    const rate = checkLoginRateLimit(email, ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed sign-in attempts. Try again in ${rate.retryAfterMinutes} minute${
            rate.retryAfterMinutes === 1 ? "" : "s"
          }.`,
        },
        { status: 429 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        redirectTo: tab === "admin" ? "/admin" : "/home",
        preview: true,
      });
    }

    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      recordFailedLogin(email, ip);
      await writeAuditLog({
        action: "login_failed",
        ip,
        userAgent,
        metadata: { email, tab },
      });
      return NextResponse.json(
        { error: "Email or password is incorrect." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, branch_id, semester, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.is_active === false) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "This account has been deactivated. Contact your department administrator." },
        { status: 403 }
      );
    }

    const role = profile?.role ?? "student";

    // Enforce Admin tab access on server
    if (tab === "admin" && role !== "admin" && role !== "faculty_admin") {
      await supabase.auth.signOut();
      await writeAuditLog({
        userId: data.user.id,
        action: "login_failed",
        ip,
        userAgent,
        metadata: { reason: "non_admin_on_admin_tab" },
      });
      return NextResponse.json(
        { error: "This account does not have admin access." },
        { status: 403 }
      );
    }

    clearLoginFailures(email, ip);

    await supabase
      .from("profiles")
      .update({
        last_sign_in_at: new Date().toISOString(),
        last_active_at: new Date().toISOString(),
      })
      .eq("id", data.user.id);

    await writeAuditLog({
      userId: data.user.id,
      action: "login_success",
      ip,
      userAgent,
      metadata: { role, tab },
    });

    if ((role === "admin" || role === "faculty_admin") && tab === "admin") {
      if (shouldBypassMfaForDemo(email)) {
        return NextResponse.json({
          role,
          requiresMfa: false,
          redirectTo: "/admin",
        });
      }
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = (factors?.totp ?? []).some((f) => f.status === "verified");
      return NextResponse.json({
        role,
        requiresMfa: !verifiedTotp,
        redirectTo: verifiedTotp ? "/admin" : "/admin/mfa",
      });
    }

    const redirectTo =
      profile?.branch_id && profile?.semester ? "/home" : "/onboarding";
    return NextResponse.json({ role, redirectTo });
  } catch {
    return NextResponse.json(
      { error: "Could not complete sign-in. Please try again." },
      { status: 500 }
    );
  }
}
