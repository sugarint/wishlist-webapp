import * as cheerio from "cheerio";
import type { ExtractedProductPartial } from "./types";
import { extractedProductSchema } from "./types";
import { resolveUrl, toPrice } from "./shared";

/**
 * Extracts product data from Open Graph / Facebook product meta tags.
 * Notably, the real OG product spec uses `product:price:amount` for the
 * *regular* price and `product:sale_price:amount` for the current price
 * when the item is on sale — not two arbitrary price fields.
 */
export function extractFromOpenGraph(
  html: string,
  pageUrl: string,
): ExtractedProductPartial | undefined {
  const $ = cheerio.load(html);

  const meta = (property: string): string | undefined => {
    const content = $(`meta[property="${property}"]`).first().attr("content");
    return content?.trim() || undefined;
  };

  const title = meta("og:title");
  const image = resolveUrl(
    meta("og:image:secure_url") ?? meta("og:image"),
    pageUrl,
  );
  const siteName = meta("og:site_name");
  const brand = meta("product:brand") ?? meta("og:brand");

  const regularPrice = toPrice(meta("product:price:amount"));
  const regularCurrency = meta("product:price:currency");
  const salePrice = toPrice(meta("product:sale_price:amount"));
  const saleCurrency = meta("product:sale_price:currency");

  const price = salePrice ?? regularPrice;
  const originalPrice = salePrice !== undefined ? regularPrice : undefined;
  const currency = (salePrice !== undefined ? saleCurrency : regularCurrency)?.toUpperCase();

  const availabilityRaw = meta("product:availability");
  const availability =
    availabilityRaw && /out\s*of\s*stock|oos/i.test(availabilityRaw)
      ? "out_of_stock"
      : availabilityRaw && /in\s*stock|available/i.test(availabilityRaw)
        ? "in_stock"
        : undefined;

  const hasAnything =
    title || image || siteName || brand || price !== undefined;
  if (!hasAnything) return undefined;

  const result = {
    title,
    image,
    siteName,
    brand,
    price,
    originalPrice,
    currency,
    availability,
  };

  const parsed = extractedProductSchema.safeParse(result);
  return parsed.success ? parsed.data : undefined;
}
