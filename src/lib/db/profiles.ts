import "server-only";
import type { DbClient } from "./types";
import type { ProfileRow } from "@/lib/supabase/database.types";

export async function getProfile(db: DbClient, userId: string): Promise<ProfileRow | null> {
  const { data, error } = await db.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data as ProfileRow | null;
}

export async function setEmailAlerts(
  db: DbClient,
  userId: string,
  enabled: boolean,
): Promise<void> {
  const { error } = await db
    .from("profiles")
    .update({ email_alerts: enabled })
    .eq("id", userId);

  if (error) throw error;
}
