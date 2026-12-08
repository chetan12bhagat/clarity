import { NextResponse } from "next/server";
import { isAllowedAuthRedirect } from "@/lib/site";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");

  const supabase = await createServerSupabase();
  if (code && supabase) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      if (nextParam && isAllowedAuthRedirect(nextParam)) {
        const target = nextParam.startsWith("/") ? `${origin}${nextParam}` : nextParam;
        return NextResponse.redirect(target);
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("branch_id, semester")
        .eq("id", data.user.id)
        .maybeSingle();

      const dest = profile?.branch_id && profile?.semester ? "/home" : "/onboarding";
      return NextResponse.redirect(`${origin}${dest}`);
    }
  }

  return NextResponse.redirect(`${origin}/home`);
}
