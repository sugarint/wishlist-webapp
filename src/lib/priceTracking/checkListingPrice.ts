import "server-only";
import { fetchPage, FetchPageError } from "@/lib/extract/fetchPage";
import { extractProduct } from "@/lib/extract";

export interface PriceCheckResult {
  /** False when the page couldn't be read this time (blocked, timed out, etc). */
  ok: boolean;
  price?: number;
  originalPrice?: number;
  currency?: string;
  onSale: boolean;
  inStock: boolean | null;
}

/**
 * Re-reads a tracked listing's own URL and re-extracts its price, reusing
 * the exact same fetch+extract pipeline as adding an item
 * (src/lib/extract/) — a price check is just the add flow's extraction
 * step, run again later. Never throws for a blocked/slow page: per the
 * spec, that just means keeping the last known price and marking this
 * check as not-ok, same as the add flow's own safety net.
 */
export async function checkListingPrice(url: string): Promise<PriceCheckResult> {
  try {
    const page = await fetchPage(url);
    const extracted = extractProduct(page.html, page.finalUrl);
    return {
      ok: true,
      price: extracted.price,
      originalPrice: extracted.originalPrice,
      currency: extracted.currency,
      onSale: extracted.onSale,
      inStock:
        extracted.availability === "unknown"
          ? null
          : extracted.availability === "in_stock",
    };
  } catch (error) {
    if (error instanceof FetchPageError) {
      return { ok: false, onSale: false, inStock: null };
    }
    throw error;
  }
}
