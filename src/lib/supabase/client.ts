import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for use in Client Components. Safe to call on every
 * render — it's a thin wrapper, not a connection.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
