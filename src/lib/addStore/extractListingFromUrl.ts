import { assertPublicHttpUrl } from "@/lib/security/ssrf";
import { fetchPage, FetchPageError } from "@/lib/extract/fetchPage";
import { extractProduct, type ExtractedProduct } from "@/lib/extract";

export { UnsafeUrlError } from "@/lib/security/ssrf";

export interface ExtractedListing {
  finalUrl: string;
  extracted: ExtractedProduct;
  /**
   * False when the page itself couldn't be read at all (blocked, timed
   * out) — meaning `extracted` is just a guess from the URL (see
   * extractProduct's slug/hostname fallback), not real product data.
   * Kept mainly for diagnostics/future use; the add flow itself already
   * surfaces this via the listing's own `last_check_ok` column.
   */
  pageReadOk: boolean;
}

/**
 * Validates a pasted URL, reads the page, and extracts whatever product
 * data is available. Kept separate from wishlist/actions.ts so the
 * fetch+extract+validate orchestration isn't tangled up with the
 * DB-writing concerns there.
 *
 * Throws UnsafeUrlError if the URL fails validation. Never throws for a
 * blocked/slow page: per the spec's manual-entry safety net, that just
 * means `extracted` falls back to whatever extractProduct() can derive
 * from the URL alone (see its slug-title fallback) and `pageReadOk` is
 * false.
 */
export async function extractListingFromUrl(rawUrl: string): Promise<ExtractedListing> {
  const url = await assertPublicHttpUrl(rawUrl);

  let html = "";
  let finalUrl = url.toString();
  let pageReadOk = false;
  try {
    const page = await fetchPage(url.toString());
    html = page.html;
    finalUrl = page.finalUrl;
    pageReadOk = true;
  } catch (error) {
    if (!(error instanceof FetchPageError)) throw error;
  }

  return { finalUrl, extracted: extractProduct(html, finalUrl), pageReadOk };
}
