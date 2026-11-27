import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles both the Google OAuth redirect and the email magic link: both
// land here with a `code` query param that gets exchanged for a session.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const redirectTo = request.nextUrl.clone();
  redirectTo.search = "";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      redirectTo.pathname = "/wishlist";
      return NextResponse.redirect(redirectTo);
    }
  }

  redirectTo.pathname = "/";
  redirectTo.searchParams.set("authError", "1");
  return NextResponse.redirect(redirectTo);
}
