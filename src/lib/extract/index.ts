import * as cheerio from "cheerio";
import type { ExtractedProduct } from "./types";
import { extractFromJsonLd } from "./jsonld";
import { extractFromOpenGraph } from "./opengraph";

export type { ExtractedProduct } from "./types";

/**
 * Extracts product data from raw HTML, in priority order: schema.org
 * JSON-LD, then Open Graph / product meta tags, then the <title> tag as a
 * last resort. Later stages only fill in fields earlier stages missed.
 *
 * Always returns a usable result — `title` falls back to the page's
 * hostname if nothing else is found, so the item can still be saved and
 * the price/etc. filled in by hand (per the spec's safety net).
 */
export function extractProduct(html: string, pageUrl: string): ExtractedProduct {
  const jsonld = extractFromJsonLd(html, pageUrl);
  const og = extractFromOpenGraph(html, pageUrl);
  const titleTag = extractTitleTag(html);

  const title =
    jsonld?.title ?? og?.title ?? titleTag ?? hostnameOf(pageUrl) ?? "Untitled item";

  const price = jsonld?.price ?? og?.price;
  const originalPrice = jsonld?.originalPrice ?? og?.originalPrice;

  return {
    title,
    brand: jsonld?.brand ?? og?.brand,
    image: jsonld?.image ?? og?.image,
    gtin: jsonld?.gtin,
    price,
    originalPrice,
    currency: jsonld?.currency ?? og?.currency,
    availability: jsonld?.availability ?? og?.availability ?? "unknown",
    siteName: og?.siteName ?? hostnameOf(pageUrl),
    onSale: Boolean(
      price !== undefined && originalPrice !== undefined && originalPrice > price,
    ),
  };
}

function extractTitleTag(html: string): string | undefined {
  const $ = cheerio.load(html);
  const text = $("title").first().text().trim();
  return text || undefined;
}

function hostnameOf(pageUrl: string): string | undefined {
  try {
    return new URL(pageUrl).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}
