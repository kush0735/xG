import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

/** Email links (account confirmation, password reset) land here: swap the code for a session, then continue. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  if (code) {
    const supabase = await supabaseServer();
    await supabase.auth.exchangeCodeForSession(code);
  }
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return NextResponse.redirect(new URL(dest, url.origin));
}
