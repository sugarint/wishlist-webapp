import { assertPublicHttpUrl } from "@/lib/security/ssrf";
import { fetchPage, FetchPageError } from "@/lib/extract/fetchPage";
import { extractProduct, type ExtractedProduct } from "@/lib/extract";

export { UnsafeUrlError } from "@/lib/security/ssrf";

export interface ExtractedListing {
  finalUrl: string;
  extracted: ExtractedProduct;
}

/**
 * Validates a pasted URL, reads the page, and extracts whatever product
 * data is available — shared between "paste one link" (new item, in
 * wishlist/actions.ts) and "add another store" (existing item, in
 * item/[id]/actions.ts) so the fetch+extract logic lives in one place.
 *
 * Throws UnsafeUrlError if the URL fails validation. Never throws for a
 * blocked/slow page: per the spec's manual-entry safety net, that just
 * means `extracted` falls back to whatever extractProduct() can derive
 * from the URL alone (see its slug-title fallback).
 */
export async function extractListingFromUrl(rawUrl: string): Promise<ExtractedListing> {
  const url = await assertPublicHttpUrl(rawUrl);

  let html = "";
  let finalUrl = url.toString();
  try {
    const page = await fetchPage(url.toString());
    html = page.html;
    finalUrl = page.finalUrl;
  } catch (error) {
    if (!(error instanceof FetchPageError)) throw error;
  }

  return { finalUrl, extracted: extractProduct(html, finalUrl) };
}
