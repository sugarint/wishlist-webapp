import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  listActiveItemsForTracking,
  updateLastAlertedPrice,
} from "@/lib/db/items";
import { updateListingPrice } from "@/lib/db/listings";
import { recordPriceHistory } from "@/lib/db/priceHistory";
import { createAlert, markAlertsEmailed } from "@/lib/db/alerts";
import { checkListingPrice } from "@/lib/priceTracking/checkListingPrice";
import { shouldAlert } from "@/lib/priceTracking/shouldAlert";
import { buildDigestEmail, type DigestEntry } from "@/lib/email/buildDigestEmail";
import { sendEmail } from "@/lib/email/resend";

export const maxDuration = 300; // Vercel: allow up to 5 minutes for a full batch.

/**
 * Daily price-check job (triggered by Vercel Cron once deployed; run by
 * hand with curl + CRON_SECRET for local testing). For every active
 * item's tracked listing: re-read the price, record history, and — per
 * the spec's drop rule (shouldAlert) — raise an alert and send one
 * digest email per affected user.
 */
export async function GET(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = createAdminClient();
  const items = await listActiveItemsForTracking(db);

  let checked = 0;
  let alertsCreated = 0;

  const digestEntriesByUser = new Map<
    string,
    { email: string; alertIds: string[]; entries: DigestEntry[] }
  >();

  for (const item of items) {
    const listing = item.listings[0];
    if (!listing) continue; // Nothing tracked for this item.

    checked++;
    const result = await checkListingPrice(listing.url);

    await updateListingPrice(db, listing.id, {
      price: result.ok ? (result.price ?? null) : listing.price,
      original_price: result.ok ? (result.originalPrice ?? null) : listing.original_price,
      currency: result.ok ? (result.currency ?? listing.currency) : listing.currency,
      on_sale: result.ok ? result.onSale : listing.on_sale,
      in_stock: result.ok ? result.inStock : listing.in_stock,
      last_check_ok: result.ok,
    });

    if (!result.ok || result.price === undefined) continue;

    await recordPriceHistory(db, {
      listing_id: listing.id,
      price: result.price,
      original_price: result.originalPrice ?? null,
      on_sale: result.onSale,
    });

    const reason = shouldAlert({
      newPrice: result.price,
      lastAlertedPrice: item.last_alerted_best_price,
      wasOnSale: listing.on_sale,
      isOnSale: result.onSale,
    });

    if (!reason) continue;

    const oldPrice = item.last_alerted_best_price;
    const alert = await createAlert(db, {
      user_id: item.user_id,
      item_id: item.id,
      listing_id: listing.id,
      old_price: oldPrice,
      new_price: result.price,
      reason,
    });
    await updateLastAlertedPrice(db, item.id, result.price);
    alertsCreated++;

    if (item.profiles?.email_alerts && item.profiles.email) {
      const bucket = digestEntriesByUser.get(item.user_id) ?? {
        email: item.profiles.email,
        alertIds: [],
        entries: [],
      };
      bucket.alertIds.push(alert.id);
      bucket.entries.push({
        itemTitle: item.title,
        oldPrice,
        newPrice: result.price,
        currency: result.currency ?? listing.currency,
        url: listing.url,
      });
      digestEntriesByUser.set(item.user_id, bucket);
    }
  }

  let emailsSent = 0;
  for (const { email, alertIds, entries } of digestEntriesByUser.values()) {
    const { subject, html } = buildDigestEmail(entries);
    try {
      await sendEmail({ to: email, subject, html });
      await markAlertsEmailed(db, alertIds);
      emailsSent++;
    } catch {
      // Best-effort: a failed email never loses the alert — it's still
      // visible in the in-app banner either way.
    }
  }

  return NextResponse.json({ checked, alertsCreated, emailsSent });
}
