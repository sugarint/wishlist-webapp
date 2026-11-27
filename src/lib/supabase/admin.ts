import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client: bypasses RLS entirely. No cookies/session
 * involved (unlike client.ts/server.ts), so this uses @supabase/supabase-js
 * directly rather than @supabase/ssr.
 *
 * Use ONLY for things RLS deliberately blocks everyone else from (right
 * now: api_usage). Never use this for anything request/user-scoped —
 * that's what src/lib/supabase/server.ts is for.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
