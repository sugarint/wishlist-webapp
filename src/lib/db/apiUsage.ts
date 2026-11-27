import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

const SERPAPI_MONTHLY_LIMIT = 230; // Free plan is 250; stop short per the spec's safety margin.

/**
 * Atomically reserves (and counts) one SerpApi call against this month's
 * usage. Returns false if the monthly limit has been reached — the caller
 * must then skip the SerpApi call entirely rather than making it anyway.
 */
export async function reserveSerpApiCall(): Promise<boolean> {
  const admin = createAdminClient();
  const month = currentMonth();

  const { data, error } = await admin.rpc("try_increment_api_usage", {
    p_provider: "serpapi",
    p_month: month,
    p_limit: SERPAPI_MONTHLY_LIMIT,
  });

  if (error) throw error;
  return Boolean(data);
}

function currentMonth(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}
