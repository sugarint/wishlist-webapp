import "server-only";
import type { DbClient } from "@/lib/db/types";
import type { ItemRow } from "@/lib/supabase/database.types";
import type { ExtractedProduct } from "@/lib/extract";
import { reserveSerpApiCall } from "@/lib/db/apiUsage";
import { searchGoogleShopping } from "./serpapi";
import { buildSearchQuery } from "./buildSearchQuery";
import { filterPlausibleOffers } from "./filterPlausibleOffers";
import { createListing } from "@/lib/db/listings";
import { recordPriceHistory } from "@/lib/db/priceHistory";

const MAX_LISTINGS = 5;

/**
 * Searches for the same product at other stores (one SerpApi call) and
 * saves up to 5 more listings, deduped against the store already saved
 * from the pasted link and filtered for plausibility (see
 * filterPlausibleOffers — Google's shopping results for a given query
 * aren't reliably consistent run to run, so this validates what comes
 * back rather than trusting it outright). Never throws: a failure here
 * (monthly limit reached, network error, bad response, everything
 * filtered out) just means fewer stores get discovered automatically —
 * "Add another store" on the item page covers the rest, per the spec's
 * safety net. It must never block the item that was already saved.
 */
export async function discoverAdditionalStores(
  db: DbClient,
  item: ItemRow,
  extracted: ExtractedProduct,
  pastedUrl: string,
): Promise<void> {
  try {
    const allowed = await reserveSerpApiCall();
    if (!allowed) return; // Monthly safety limit reached.

    const query = buildSearchQuery(extracted);
    if (!query) return;

    const offers = await searchGoogleShopping(query);
    const pastedHost = hostnameOf(pastedUrl);
    const deduped = offers.filter((offer) => hostnameOf(offer.url) !== pastedHost);
    const plausible = filterPlausibleOffers(deduped, extracted).slice(0, MAX_LISTINGS);

    for (const offer of plausible) {
      const hasPrice = offer.price !== undefined;

      const listing = await createListing(db, {
        item_id: item.id,
        store_name: offer.storeName,
        url: offer.url,
        price: offer.price ?? null,
        original_price: offer.originalPrice ?? null,
        currency: offer.currency ?? null,
        on_sale: offer.onSale,
        in_stock: offer.inStock ?? null,
        source: "serpapi",
        last_checked_at: hasPrice ? new Date().toISOString() : null,
        last_check_ok: hasPrice,
      });

      if (hasPrice) {
        await recordPriceHistory(db, {
          listing_id: listing.id,
          price: offer.price,
          original_price: offer.originalPrice ?? null,
          on_sale: offer.onSale,
        });
      }
    }
  } catch {
    // Best-effort: discovery failing is never a reason to fail the add.
  }
}

function hostnameOf(url: string): string | undefined {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}
