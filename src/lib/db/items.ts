import "server-only";
import type { DbClient } from "./types";
import type {
  ItemForTracking,
  ItemInsert,
  ItemRow,
  ItemStatus,
  ItemWithListings,
} from "@/lib/supabase/database.types";

export async function createItem(
  db: DbClient,
  input: ItemInsert,
): Promise<ItemRow> {
  const { data, error } = await db
    .from("items")
    .insert(input)
    .select()
    .single();

  if (error) throw error;
  return data as ItemRow;
}

export async function listItemsByStatus(
  db: DbClient,
  userId: string,
  status: ItemStatus,
): Promise<ItemWithListings[]> {
  const { data, error } = await db
    .from("items")
    .select("*, listings(*)")
    .eq("user_id", userId)
    .eq("status", status)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as ItemWithListings[];
}

export async function setItemStatus(
  db: DbClient,
  userId: string,
  itemId: string,
  status: ItemStatus,
): Promise<void> {
  const { error } = await db
    .from("items")
    .update({ status })
    .eq("id", itemId)
    .eq("user_id", userId);

  if (error) throw error;
}

/** Permanently removes an item (cascades to its listing/price history/alerts). */
export async function deleteItem(db: DbClient, userId: string, itemId: string): Promise<void> {
  const { error } = await db.from("items").delete().eq("id", itemId).eq("user_id", userId);
  if (error) throw error;
}

export async function updateNote(
  db: DbClient,
  userId: string,
  itemId: string,
  note: string | null,
): Promise<void> {
  const { error } = await db
    .from("items")
    .update({ note })
    .eq("id", itemId)
    .eq("user_id", userId);

  if (error) throw error;
}

/**
 * Every active item across every user, with its one listing and its
 * owner's email prefs — for the daily price-check job only (hence takes
 * the admin/service-role client, not a user-scoped one: this
 * deliberately crosses RLS boundaries by design).
 */
export async function listActiveItemsForTracking(db: DbClient): Promise<ItemForTracking[]> {
  const { data, error } = await db
    .from("items")
    .select("*, listings(*), profiles(email, email_alerts)")
    .eq("status", "active");

  if (error) throw error;
  return (data ?? []) as ItemForTracking[];
}

export async function updateLastAlertedPrice(
  db: DbClient,
  itemId: string,
  price: number,
): Promise<void> {
  const { error } = await db
    .from("items")
    .update({ last_alerted_best_price: price })
    .eq("id", itemId);

  if (error) throw error;
}

/**
 * Seeds the drop-detection baseline the first time an item gets a price
 * at all (e.g. typed in by hand after the automatic read failed, rather
 * than known at add-time) — a no-op once a baseline already exists, so
 * it never overwrites a real alerted price. The `is null` guard makes
 * this a single atomic statement rather than a read-then-write race.
 */
export async function seedBaselinePriceIfUnset(
  db: DbClient,
  itemId: string,
  price: number,
): Promise<void> {
  const { error } = await db
    .from("items")
    .update({ last_alerted_best_price: price })
    .eq("id", itemId)
    .is("last_alerted_best_price", null);

  if (error) throw error;
}
