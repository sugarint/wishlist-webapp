import { toPrice, firstNonEmptyString } from "@/lib/extract/shared";
import { discoveredOfferSchema, type DiscoveredOffer } from "./types";

/**
 * Pure parser, kept separate (and free of the "server-only" import) so
 * it's unit-testable without a live API key.
 *
 * SerpApi's Google Shopping response shape has shifted over time (classic
 * `shopping_results` with a direct merchant `link`, vs newer "immersive"
 * results that often only expose a Google-hosted `product_link` and need a
 * second API call for a true per-store link). To keep this to exactly one
 * SerpApi call per add (per the spec's budget), this prefers a direct
 * merchant `link` when present and falls back to `product_link` — not
 * perfectly "direct" in that case, but still a working product link rather
 * than nothing. Results with no usable URL at all are dropped.
 *
 * Returns every valid result, uncapped — discoverAdditionalStores applies
 * filterPlausibleOffers() and the "keep up to 5" limit afterwards, since
 * filtering needs the full candidate list to work with (capping here
 * first could throw away the results that would've survived filtering).
 */
export function parseShoppingResults(raw: unknown): DiscoveredOffer[] {
  if (!raw || typeof raw !== "object") return [];
  const results = (raw as Record<string, unknown>).shopping_results;
  if (!Array.isArray(results)) return [];

  const offers: DiscoveredOffer[] = [];

  for (const entry of results) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;

    const storeName = firstNonEmptyString(item.source);
    const url = firstNonEmptyString(item.link, item.product_link);
    if (!storeName || !url) continue;

    const price = toPrice(item.extracted_price ?? item.price);
    const originalPrice = toPrice(item.extracted_old_price ?? item.old_price);

    const candidate = {
      storeName,
      url,
      title: firstNonEmptyString(item.title),
      price,
      originalPrice,
      currency: "GBP" as const, // Search is region-locked to gl=uk; SerpApi doesn't give a reliable per-item currency field here.
      onSale: Boolean(price !== undefined && originalPrice !== undefined && originalPrice > price),
    };

    const parsed = discoveredOfferSchema.safeParse(candidate);
    if (parsed.success) offers.push(parsed.data);
  }

  return offers;
}
