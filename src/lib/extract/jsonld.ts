import * as cheerio from "cheerio";
import type { ExtractedProductPartial } from "./types";
import { availabilitySchema, extractedProductSchema } from "./types";
import { firstNonEmptyString, resolveUrl, toPrice } from "./shared";

type JsonLdNode = Record<string, unknown>;

/**
 * Extracts product data from schema.org JSON-LD <script> tags, in the
 * priority order the spec calls for: a bare Product node, a Product
 * nested inside an @graph array, and (per node) an offers array.
 */
export function extractFromJsonLd(
  html: string,
  pageUrl: string,
): ExtractedProductPartial | undefined {
  const $ = cheerio.load(html);
  const scripts = $('script[type="application/ld+json"]');

  for (const script of scripts.toArray()) {
    const raw = $(script).contents().text();
    if (!raw.trim()) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue; // Malformed JSON-LD on an otherwise fine page; skip it.
    }

    const productNode = findProductNode(parsed);
    if (productNode) {
      const result = productNodeToExtracted(productNode, pageUrl);
      const parsedResult = extractedProductSchema.safeParse(result);
      if (parsedResult.success) return parsedResult.data;
    }
  }

  return undefined;
}

/** Depth-limited search: a Product node directly, or nested one level via @graph. */
function findProductNode(node: unknown): JsonLdNode | undefined {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductNode(item);
      if (found) return found;
    }
    return undefined;
  }

  if (!node || typeof node !== "object") return undefined;
  const obj = node as JsonLdNode;

  if (isProductType(obj["@type"])) return obj;
  if (obj["@graph"] !== undefined) return findProductNode(obj["@graph"]);

  return undefined;
}

function isProductType(type: unknown): boolean {
  const types = Array.isArray(type) ? type : [type];
  return types.some((t) => typeof t === "string" && /product/i.test(t));
}

function productNodeToExtracted(
  node: JsonLdNode,
  pageUrl: string,
): ExtractedProductPartial {
  const title = firstNonEmptyString(node.name);
  const brand = extractBrand(node.brand);
  const image = resolveUrl(extractImage(node.image), pageUrl);

  // A schema.org ProductGroup (common on Shopify: one JSON-LD node per
  // product page, with no offers of its own — instead a hasVariant array
  // of per-size/colour Product nodes, each with its own offer and gtin).
  // Pick the variant the pasted URL actually points at (its own offer
  // carries a ?variant=<id> that matches the page URL's), falling back to
  // the first variant with a usable offer when that match can't be made.
  const variant = selectVariant(node, pageUrl);
  const offerSource = variant ?? node;

  const gtin = extractGtin(offerSource) ?? extractGtin(node);
  const offer = pickOffer(offerSource.offers);
  const { price, originalPrice, currency } = offer
    ? extractPriceInfo(offer)
    : { price: undefined, originalPrice: undefined, currency: undefined };
  const availability = offer ? extractAvailability(offer.availability) : undefined;

  return {
    title,
    brand,
    image,
    gtin,
    price,
    originalPrice,
    currency,
    availability,
  };
}

/**
 * Resolves a ProductGroup's hasVariant array (schema.org calls these
 * "variants" of the group — e.g. size/colour) to the one specific variant
 * the pasted URL is for. Returns undefined when the node has no variants
 * at all (a plain Product node), which leaves productNodeToExtracted's
 * fallback to the node itself unchanged.
 */
function selectVariant(node: JsonLdNode, pageUrl: string): JsonLdNode | undefined {
  const raw = node.hasVariant;
  const variants = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? [raw]
      : [];
  const candidates = variants.filter(
    (v): v is JsonLdNode => Boolean(v) && typeof v === "object",
  );
  if (candidates.length === 0) return undefined;

  const targetVariantId = variantQueryParam(pageUrl);
  if (targetVariantId) {
    const matched = candidates.find((v) => offerUrlOf(v)?.includes(targetVariantId));
    if (matched) return matched;
  }

  return candidates.find((v) => v.offers !== undefined) ?? candidates[0];
}

function variantQueryParam(pageUrl: string): string | undefined {
  try {
    return new URL(pageUrl).searchParams.get("variant") ?? undefined;
  } catch {
    return undefined;
  }
}

function offerUrlOf(variant: JsonLdNode): string | undefined {
  const offers = variant.offers;
  const list = Array.isArray(offers) ? offers : offers ? [offers] : [];
  for (const o of list) {
    if (o && typeof o === "object" && typeof (o as JsonLdNode).url === "string") {
      return (o as JsonLdNode).url as string;
    }
  }
  return undefined;
}

function extractBrand(rawBrand: unknown): string | undefined {
  if (typeof rawBrand === "string") return rawBrand.trim() || undefined;
  if (Array.isArray(rawBrand)) return extractBrand(rawBrand[0]);
  if (rawBrand && typeof rawBrand === "object") {
    return firstNonEmptyString((rawBrand as JsonLdNode).name);
  }
  return undefined;
}

function extractImage(rawImage: unknown): string | undefined {
  if (typeof rawImage === "string") return rawImage;
  if (Array.isArray(rawImage)) return extractImage(rawImage[0]);
  if (rawImage && typeof rawImage === "object") {
    return firstNonEmptyString((rawImage as JsonLdNode).url);
  }
  return undefined;
}

/** Priority order matches the spec: gtin13, gtin, gtin12 (then gtin8/gtin14 as extras). */
function extractGtin(node: JsonLdNode): string | undefined {
  const candidates = [
    node.gtin13,
    node.gtin,
    node.gtin12,
    node.gtin14,
    node.gtin8,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" || typeof candidate === "number") {
      const value = String(candidate).trim();
      if (/^\d{6,14}$/.test(value)) return value;
    }
  }
  return undefined;
}

/**
 * Normalizes offers (bare Offer, array of Offers, or an AggregateOffer with
 * nested offers / a lowPrice-highPrice range) into one representative
 * offer, preferring the first one with a usable price.
 */
function pickOffer(rawOffers: unknown): JsonLdNode | undefined {
  const flattened = flattenOffers(rawOffers);
  if (flattened.length === 0) return undefined;

  const withPrice = flattened.find((offer) => toPrice(extractRawPrice(offer)) !== undefined);
  return withPrice ?? flattened[0];
}

function flattenOffers(rawOffers: unknown): JsonLdNode[] {
  if (!rawOffers) return [];

  if (Array.isArray(rawOffers)) {
    return rawOffers.flatMap((offer) => flattenOffers(offer));
  }

  if (typeof rawOffers !== "object") return [];
  const offer = rawOffers as JsonLdNode;

  const types = Array.isArray(offer["@type"]) ? offer["@type"] : [offer["@type"]];
  const isAggregate = types.some((t) => typeof t === "string" && /AggregateOffer/i.test(t));

  if (isAggregate) {
    if (offer.offers !== undefined) return flattenOffers(offer.offers);
    // No nested offers: synthesize one from the low end of the range.
    if (offer.lowPrice !== undefined || offer.highPrice !== undefined) {
      return [
        {
          price: offer.lowPrice ?? offer.highPrice,
          priceCurrency: offer.priceCurrency,
        },
      ];
    }
    return [];
  }

  return [offer];
}

function extractRawPrice(offer: JsonLdNode): unknown {
  const spec = offer.priceSpecification;
  if (spec && typeof spec === "object" && !Array.isArray(spec)) {
    const specObj = spec as JsonLdNode;
    if (specObj.price !== undefined) return specObj.price;
  }
  return offer.price;
}

/**
 * Reads price + original price from an offer. Handles the common
 * real-world patterns: a plain `price`, and a `priceSpecification` that's
 * either a single PriceSpecification or a CompoundPriceSpecification whose
 * `priceComponent` entries are tagged ListPrice/SalePrice.
 */
function extractPriceInfo(offer: JsonLdNode): {
  price: number | undefined;
  originalPrice: number | undefined;
  currency: string | undefined;
} {
  let price: number | undefined;
  let originalPrice: number | undefined;
  let currency: string | undefined = toCurrencyCode(offer.priceCurrency);

  const spec = offer.priceSpecification;
  if (spec && typeof spec === "object") {
    const specs = Array.isArray(spec) ? spec : [spec];
    for (const s of specs) {
      if (!s || typeof s !== "object") continue;
      const specObj = s as JsonLdNode;
      const components = Array.isArray(specObj.priceComponent)
        ? specObj.priceComponent
        : specObj.priceComponent
          ? [specObj.priceComponent]
          : [specObj];

      for (const component of components) {
        if (!component || typeof component !== "object") continue;
        const comp = component as JsonLdNode;
        const value = toPrice(comp.price);
        if (value === undefined) continue;

        const priceType = firstNonEmptyString(comp.priceType) ?? "";
        if (/SalePrice|CurrentPrice|FinalPrice/i.test(priceType)) {
          price = value;
        } else if (
          /ListPrice|RegularPrice|StrikethroughPrice|ComparisonPrice|OriginalPrice|MSRP/i.test(
            priceType,
          )
        ) {
          // "Strikethrough"/"Comparison"/etc. all mean the same thing in
          // practice: the higher reference price shown crossed out next to
          // the real one (found via real testing on skims.com's Shopify
          // JSON-LD, which tags it StrikethroughPrice) — definitely the
          // *original* price, not the current one.
          originalPrice = value;
        } else if (price === undefined) {
          price = value;
        }

        currency = currency ?? toCurrencyCode(comp.priceCurrency);
      }
    }
  }

  if (price === undefined) {
    price = toPrice(offer.price);
  }

  if (originalPrice === undefined) {
    const fallback =
      offer.listPrice ?? offer.regularPrice ?? offer.wasPrice ?? offer.highPrice ?? offer.strikethroughPrice;
    originalPrice = toPrice(fallback);
  }

  return { price, originalPrice, currency };
}

function toCurrencyCode(value: unknown): string | undefined {
  const str = firstNonEmptyString(value);
  return str && str.length === 3 ? str.toUpperCase() : undefined;
}

function extractAvailability(raw: unknown) {
  const str = firstNonEmptyString(raw);
  if (!str) return undefined;
  if (/OutOfStock|SoldOut|Discontinued/i.test(str)) {
    return availabilitySchema.parse("out_of_stock");
  }
  if (/InStock|PreOrder|PreSale|LimitedAvailability|BackOrder/i.test(str)) {
    return availabilitySchema.parse("in_stock");
  }
  return undefined;
}
