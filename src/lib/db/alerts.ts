import "server-only";
import type { DbClient } from "./types";
import type { AlertInsert, AlertRow } from "@/lib/supabase/database.types";

export async function createAlert(db: DbClient, input: AlertInsert): Promise<AlertRow> {
  const { data, error } = await db.from("alerts").insert(input).select().single();
  if (error) throw error;
  return data as AlertRow;
}

export async function markAlertsEmailed(db: DbClient, alertIds: string[]): Promise<void> {
  if (alertIds.length === 0) return;
  const { error } = await db.from("alerts").update({ emailed: true }).in("id", alertIds);
  if (error) throw error;
}

/** For the /wishlist in-app banner. */
export async function listUnseenAlerts(db: DbClient, userId: string): Promise<AlertRow[]> {
  const { data, error } = await db
    .from("alerts")
    .select("*")
    .eq("user_id", userId)
    .eq("seen", false)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as AlertRow[];
}

export async function markAlertsSeen(db: DbClient, userId: string): Promise<void> {
  const { error } = await db
    .from("alerts")
    .update({ seen: true })
    .eq("user_id", userId)
    .eq("seen", false);

  if (error) throw error;
}
