import type { createClient } from "@/lib/supabase/server";

/** The request-scoped Supabase client every data-access function takes. */
export type DbClient = Awaited<ReturnType<typeof createClient>>;
