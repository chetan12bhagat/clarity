import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { shouldBypassMfaForDemo } from "./lib/auth/security";
import { getOldHostRedirect } from "./lib/site";
import { getSupabaseConfig, isSupabaseConfigured } from "./lib/supabase/config";

const ADMIN_IDLE_MS = 8 * 60 * 60 * 1000; // 8 hours

export async function proxy(request: NextRequest) {
  const redirectTarget = getOldHostRedirect(
    request.url,
    request.headers.get("host")
  );
  if (redirectTarget) {
    return NextResponse.redirect(redirectTarget, { status: 308 });
  }

  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return response;
  }

  const { url, anonKey } = getSupabaseConfig();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/admin")) {
    if (!user) {
      return NextResponse.redirect(new URL("/login?role=admin", request.url));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active, last_active_at")
      .eq("id", user.id)
      .maybeSingle();

    if (
      (profile?.role !== "admin" && profile?.role !== "faculty_admin") ||
      profile?.is_active === false
    ) {
      return NextResponse.redirect(new URL("/home?notice=no-access", request.url));
    }

    if (profile.role === "faculty_admin" && pathname.startsWith("/admin/users")) {
      return NextResponse.redirect(new URL("/admin?notice=no-access", request.url));
    }

    if (profile.last_active_at) {
      const idleMs = Date.now() - new Date(profile.last_active_at).getTime();
      if (idleMs > ADMIN_IDLE_MS) {
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/login?role=admin", request.url));
      }
    }

    await supabase
      .from("profiles")
      .update({ last_active_at: new Date().toISOString() })
      .eq("id", user.id);

    if (pathname !== "/admin/mfa" && !shouldBypassMfaForDemo(user.email)) {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const hasVerifiedTotp = (factors?.totp ?? []).some((f) => f.status === "verified");
      if (!hasVerifiedTotp) {
        return NextResponse.redirect(new URL("/admin/mfa", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
