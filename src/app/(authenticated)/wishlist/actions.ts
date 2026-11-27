"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { assertPublicHttpUrl, UnsafeUrlError } from "@/lib/security/ssrf";
import { fetchPage, FetchPageError } from "@/lib/extract/fetchPage";
import { extractProduct } from "@/lib/extract";
import { createItem, setItemStatus, updateNote } from "@/lib/db/items";
import { createListing, setManualPrice } from "@/lib/db/listings";
import { recordPriceHistory } from "@/lib/db/priceHistory";

export type ActionResult = { error: string } | { success: true };

const OK: ActionResult = { success: true };

/**
 * Paste a link -> read the page -> extract product data -> save the item
 * and its first listing. If the page can't be read or has no usable
 * price, the item is still saved (per the spec's manual-entry safety
 * net) and the UI shows a manual price input for it.
 */
export async function addItemAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const rawUrl = String(formData.get("url") ?? "").trim();

  if (!rawUrl) {
    return { error: "Paste a product link first." };
  }

  let url: URL;
  try {
    url = await assertPublicHttpUrl(rawUrl);
  } catch (error) {
    return { error: error instanceof UnsafeUrlError ? error.message : "That link didn't look right." };
  }

  let html = "";
  let finalUrl = url.toString();
  try {
    const page = await fetchPage(url.toString());
    html = page.html;
    finalUrl = page.finalUrl;
  } catch (error) {
    // Couldn't read the page (blocked, timed out, etc). Fall through and
    // save the item anyway with whatever little we know, rather than
    // failing the whole add — the user can fill in the rest by hand.
    if (!(error instanceof FetchPageError)) throw error;
  }

  const extracted = extractProduct(html, finalUrl);
  const db = await createClient();

  const item = await createItem(db, {
    user_id: user.id,
    title: extracted.title,
    brand: extracted.brand ?? null,
    gtin: extracted.gtin ?? null,
    image_url: extracted.image ?? null,
    source_url: finalUrl,
  });

  const storeName = extracted.siteName ?? hostnameOf(finalUrl) ?? "Unknown store";
  const hasPrice = extracted.price !== undefined;

  const listing = await createListing(db, {
    item_id: item.id,
    store_name: storeName,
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

  revalidatePath("/wishlist");
  return OK;
}

const manualPriceSchema = z.object({
  listingId: z.uuid(),
  price: z.coerce.number().positive().finite(),
});

export async function setManualPriceAction(formData: FormData): Promise<ActionResult> {
  await requireUser();

  const parsed = manualPriceSchema.safeParse({
    listingId: formData.get("listingId"),
    price: formData.get("price"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid price." };
  }

  const db = await createClient();
  await setManualPrice(db, parsed.data.listingId, parsed.data.price);
  await recordPriceHistory(db, { listing_id: parsed.data.listingId, price: parsed.data.price });

  revalidatePath("/wishlist");
  return OK;
}

const noteSchema = z.object({
  itemId: z.uuid(),
  note: z.string().trim().max(280).optional(),
});

export async function updateNoteAction(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = noteSchema.safeParse({
    itemId: formData.get("itemId"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) {
    return { error: "That note is too long (280 characters max)." };
  }

  const db = await createClient();
  await updateNote(db, user.id, parsed.data.itemId, parsed.data.note ?? null);

  revalidatePath("/wishlist");
  revalidatePath("/archive");
  return OK;
}

// Returns void, not ActionResult: it's wired to a plain <form action={...}>
// with a hidden itemId input we control ourselves, not useActionState, so
// there's no inline error UI to feed — and `<form action>` only accepts
// actions typed to return void | Promise<void>.
export async function archiveItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = String(formData.get("itemId") ?? "");
  if (!itemId) throw new Error("Missing item.");

  const db = await createClient();
  await setItemStatus(db, user.id, itemId, "archived");

  revalidatePath("/wishlist");
  revalidatePath("/archive");
}

function hostnameOf(pageUrl: string): string | undefined {
  try {
    return new URL(pageUrl).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}
