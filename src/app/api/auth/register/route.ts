import { NextRequest, NextResponse } from "next/server";
import { sanitizeRegistrationRole } from "@/lib/auth/security";
import { absoluteUrl } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      branchId?: string;
      year?: number;
      semester?: number;
      role?: unknown;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const fullName = (body.fullName ?? "").trim();

    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Enter your full name, college email, and a password of at least 8 characters." },
        { status: 400 }
      );
    }

    // Always force student role regardless of client payload
    const enforcedRole = sanitizeRegistrationRole(body.role);

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        role: enforcedRole,
        requiresVerification: false,
        redirectTo: "/home",
      });
    }

    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: absoluteUrl("/auth/callback"),
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (data.user) {
      await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          branch_id: body.branchId || null,
          year: body.year ?? null,
          semester: body.semester ?? null,
        })
        .eq("id", data.user.id);
    }

    return NextResponse.json({
      role: enforcedRole,
      requiresVerification: !data.session,
      redirectTo: data.session ? "/home" : "/login",
    });
  } catch {
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
