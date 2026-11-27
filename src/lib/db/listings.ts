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
 * Removes a listing the user flagged as the wrong product ("Not the same
 * item?") or no longer wants tracked. Ownership is enforced by RLS via
 * the item_id -> items.user_id chain, same as setManualPrice below.
 */
export async function deleteListing(db: DbClient, listingId: string): Promise<void> {
  const { error } = await db.from("listings").delete().eq("id", listingId);
  if (error) throw error;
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
