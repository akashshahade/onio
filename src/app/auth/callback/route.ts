import { NextResponse } from "next/server";

import { accountFromUser } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";

function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (next === "/reset-password") return NextResponse.redirect(`${origin}/reset-password`);
      const { data } = await supabase.auth.getUser();
      const account = data.user ? accountFromUser(data.user) : null;
      const fallback = account?.onboarded ? "/app" : "/onboarding";
      return NextResponse.redirect(`${origin}${account?.onboarded && next ? next : fallback}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=confirm`);
}
