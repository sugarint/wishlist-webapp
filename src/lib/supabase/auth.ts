import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string | null;
}

/**
 * The signed-in user for the current request, or null. Uses `getClaims()`,
 * which verifies the access token's signature locally rather than trusting
 * an unverified cookie — this is the current Supabase-recommended way to
 * protect pages and data server-side (superseding the older `getSession()`
 * advice).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    return null;
  }

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
}

/** Like getCurrentUser, but throws if signed out. Use in Server Actions and
 * Route Handlers that must never run unauthenticated. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized: no signed-in user");
  }
  return user;
}
