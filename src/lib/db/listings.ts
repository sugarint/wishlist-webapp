import "server-only";
import type { DbClient } from "./types";
import type { ListingInsert, ListingRow } from "@/lib/supabase/database.types";

export async function createListing(
  db: DbClient,
  input: ListingInsert,
): Promise<ListingRow> {
  const { data, error } = await db
    .from("listings")
    .insert(input)
    .select()
    .single();

  if (error) throw error;
  return data as ListingRow;
}

/**
 * Sets a price the user typed in by hand, for a listing whose price
 * couldn't be read automatically. Ownership is enforced by RLS (via the
 * item_id -> items.user_id chain), so no explicit userId check is needed
 * here, unlike the items.ts functions.
 */
export async function setManualPrice(
  db: DbClient,
  listingId: string,
  price: number,
): Promise<ListingRow> {
  const { data, error } = await db
    .from("listings")
    .update({
      price,
      last_check_ok: true,
      last_checked_at: new Date().toISOString(),
    })
    .eq("id", listingId)
    .select()
    .single();

  if (error) throw error;
  return data as ListingRow;
}
