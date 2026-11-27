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
    jsonld?.title ??
    og?.title ??
    titleTag ??
    titleFromSlug(pageUrl) ??
    hostnameOf(pageUrl) ??
    "Untitled item";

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

/**
 * Last resort before the bare hostname: some stores (often behind
 * Cloudflare or similar bot protection) block the read outright, so there's
 * no HTML to extract anything from at all. The URL's last path segment is
 * usually a descriptive product slug ("kylie-button-top-graphite"), so turn
 * that into a readable title rather than just showing the domain.
 */
function titleFromSlug(pageUrl: string): string | undefined {
  let path: string;
  try {
    path = new URL(pageUrl).pathname;
  } catch {
    return undefined;
  }

  const segments = path.split("/").filter(Boolean);
  const slug = segments.at(-1);
  if (!slug) return undefined;

  // Shopify/variant-style slugs are sometimes just numeric IDs or short
  // codes with no words in them — not worth titling from those.
  if (!/[a-z]{3}/i.test(slug)) return undefined;

  const words = slug
    .replace(/\.(html?|php|aspx?)$/i, "")
    .split(/[-_]+/)
    // Drop purely-numeric segments (SKU/product-ID codes like
    // "1248999001" tacked onto the end of the slug) — not real words,
    // and they'd otherwise end up looking like part of the title.
    .filter((word) => word.length > 0 && !/^\d+$/.test(word));
  if (words.length === 0) return undefined;

  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function hostnameOf(pageUrl: string): string | undefined {
  try {
    return new URL(pageUrl).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}
