"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { extractListingFromUrl, UnsafeUrlError } from "@/lib/addStore/extractListingFromUrl";
import { createListing } from "@/lib/db/listings";
import { recordPriceHistory } from "@/lib/db/priceHistory";
import { deleteListing } from "@/lib/db/listings";
import type { ActionResult } from "@/app/(authenticated)/wishlist/actions";

const addStoreSchema = z.object({
  itemId: z.uuid(),
  url: z.string().trim().min(1),
});

/**
 * "Add another store": paste an extra link by hand for an item that
 * already exists, per the spec's safety net. Reuses the same
 * fetch+extract pipeline as adding a brand-new item.
 */
export async function addStoreManuallyAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireUser();

  const parsed = addStoreSchema.safeParse({
    itemId: formData.get("itemId"),
    url: formData.get("url"),
  });
  if (!parsed.success) {
    return { error: "Paste a product link first." };
  }

  let finalUrl: string;
  let extracted: Awaited<ReturnType<typeof extractListingFromUrl>>["extracted"];
  try {
    ({ finalUrl, extracted } = await extractListingFromUrl(parsed.data.url));
  } catch (error) {
    return { error: error instanceof UnsafeUrlError ? error.message : "That link didn't look right." };
  }

  const db = await createClient();
  const hasPrice = extracted.price !== undefined;

  const listing = await createListing(db, {
    item_id: parsed.data.itemId,
    store_name: extracted.siteName ?? "Unknown store",
    url: finalUrl,
    price: extracted.price ?? null,
    original_price: extracted.originalPrice ?? null,
    currency: extracted.currency ?? null,
    on_sale: extracted.onSale,
    in_stock:
      extracted.availability === "unknown" ? null : extracted.availability === "in_stock",
    source: "pasted",
    last_checked_at: hasPrice ? new Date().toISOString() : null,
    last_check_ok: hasPrice,
  });

  if (hasPrice) {
    await recordPriceHistory(db, {
      listing_id: listing.id,
      price: extracted.price,
      original_price: extracted.originalPrice ?? null,
      on_sale: extracted.onSale,
    });
  }

  revalidatePath(`/item/${parsed.data.itemId}`);
  revalidatePath("/wishlist");
  return { success: true };
}

// Returns void: wired to a plain <form action> with a hidden listingId
// input, same reasoning as archiveItemAction in wishlist/actions.ts.
export async function removeListingAction(formData: FormData): Promise<void> {
  await requireUser();
  const listingId = String(formData.get("listingId") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  if (!listingId) throw new Error("Missing listing.");

  const db = await createClient();
  await deleteListing(db, listingId);

  if (itemId) revalidatePath(`/item/${itemId}`);
  revalidatePath("/wishlist");
}
