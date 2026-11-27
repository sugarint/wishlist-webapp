import "server-only";
import type { DbClient } from "./types";
import type { PriceHistoryInsert } from "@/lib/supabase/database.types";

export async function recordPriceHistory(
  db: DbClient,
  input: PriceHistoryInsert,
): Promise<void> {
  const { error } = await db.from("price_history").insert(input);
  if (error) throw error;
}
