import type { ExtractedProduct } from "@/lib/extract";
import type { DiscoveredOffer } from "./types";

/**
 * Drops offers that clearly aren't the same product.
 *
 * Found via real testing: the exact same search query, re-run back to
 * back with caching disabled, returned correctly brand-matched results
 * once and completely unrelated products (other brands, even unrelated
 * categories) the next time. The query text wasn't the deciding factor —
 * Google's own ranking is just noisy for products without a lot of
 * shopping volume. That means no amount of query engineering can
 * guarantee a clean result set; what we *can* do is validate what comes
 * back before trusting it.
 *
 * When we know the brand, an offer whose own title doesn't mention it at
 * all is almost certainly a different product, not a close colour/size
 * variant — in which case showing fewer (possibly zero) discovered
 * stores is far better than confidently presenting the wrong product as
 * an "alternative retailer". This is a blunt check, not a guarantee (it
 * won't catch a wrong product from the *same* brand), which is exactly
 * why "Not the same item?" on the item page still exists as the spec's
 * own safety net for whatever this doesn't catch.
 */
export function filterPlausibleOffers(
  offers: DiscoveredOffer[],
  extracted: ExtractedProduct,
): DiscoveredOffer[] {
  const brand = extracted.brand?.trim().toLowerCase();
  if (!brand) return offers; // Nothing to check against — accept as-is.

  return offers.filter((offer) => {
    if (!offer.title) return true; // No title to check; don't penalize missing data.
    return offer.title.toLowerCase().includes(brand);
  });
}
