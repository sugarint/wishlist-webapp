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

/** What the daily price-check job writes back after re-reading a listing's page. */
export interface ListingPriceUpdate {
  price: number | null;
  original_price: number | null;
  currency: string | null;
  on_sale: boolean;
  in_stock: boolean | null;
  last_check_ok: boolean;
}

export async function updateListingPrice(
  db: DbClient,
  listingId: string,
  update: ListingPriceUpdate,
): Promise<void> {
  const { error } = await db
    .from("listings")
    .update({ ...update, last_checked_at: new Date().toISOString() })
    .eq("id", listingId);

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
