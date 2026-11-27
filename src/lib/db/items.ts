import "server-only";
import type { DbClient } from "./types";
import type {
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

export async function getItemWithListings(
  db: DbClient,
  userId: string,
  itemId: string,
): Promise<ItemWithListings | null> {
  const { data, error } = await db
    .from("items")
    .select("*, listings(*)")
    .eq("id", itemId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data as ItemWithListings | null;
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
