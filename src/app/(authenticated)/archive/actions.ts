"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { setItemStatus } from "@/lib/db/items";

// Returns void (see the matching note on archiveItemAction) since this is
// wired to a plain <form action={...}>, not useActionState.
export async function unarchiveItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = String(formData.get("itemId") ?? "");
  if (!itemId) throw new Error("Missing item.");

  const db = await createClient();
  await setItemStatus(db, user.id, itemId, "active");

  revalidatePath("/wishlist");
  revalidatePath("/archive");
}
