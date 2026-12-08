import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { writeAuditLog } from "@/lib/auth/security";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, preview: true });
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: actor } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (actor?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin role required." }, { status: 403 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required for admin user management." },
      { status: 500 }
    );
  }

  const adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const body = (await request.json()) as {
    action: "change_role" | "invite_admin" | "toggle_active" | "reset_password";
    targetUserId?: string;
    newRole?: "student" | "contributor" | "admin";
    email?: string;
    isActive?: boolean;
  };

  if (body.action === "change_role" && body.targetUserId && body.newRole) {
    if (body.targetUserId === user.id && body.newRole !== "admin") {
      return NextResponse.json(
        { error: "You cannot remove your own admin role." },
        { status: 400 }
      );
    }

    if (body.newRole !== "admin") {
      const { count } = await adminClient
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");
      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          { error: "Cannot demote the last remaining admin." },
          { status: 400 }
        );
      }
    }

    const { error } = await adminClient
      .from("profiles")
      .update({ role: body.newRole })
      .eq("id", body.targetUserId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await writeAuditLog({
      userId: user.id,
      action: "role_changed",
      ip,
      userAgent,
      metadata: { targetUserId: body.targetUserId, newRole: body.newRole },
    });

    return NextResponse.json({ ok: true });
  }

  if (body.action === "invite_admin" && body.email) {
    const email = body.email.trim().toLowerCase();
    const { data: invited, error: invErr } = await adminClient.auth.admin.inviteUserByEmail(
      email
    );
    if (invErr || !invited.user) {
      return NextResponse.json({ error: invErr?.message ?? "Invite failed" }, { status: 400 });
    }

    await adminClient.from("profiles").upsert({
      id: invited.user.id,
      email,
      role: "admin",
      is_active: true,
    });

    await writeAuditLog({
      userId: user.id,
      action: "admin_created",
      ip,
      userAgent,
      metadata: { invitedEmail: email },
    });

    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_active" && body.targetUserId) {
    if (body.targetUserId === user.id && body.isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own admin account." },
        { status: 400 }
      );
    }
    const { error } = await adminClient
      .from("profiles")
      .update({ is_active: Boolean(body.isActive) })
      .eq("id", body.targetUserId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reset_password" && body.email) {
    const { error } = await adminClient.auth.resetPasswordForEmail(body.email);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
