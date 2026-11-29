"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { setEmailAlerts } from "@/lib/db/profiles";

export async function setEmailAlertsAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const enabled = formData.get("emailAlerts") === "on";

  const db = await createClient();
  await setEmailAlerts(db, user.id, enabled);

  revalidatePath("/settings");
}
