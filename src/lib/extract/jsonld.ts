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
  const gtin = extractGtin(node);

  const offer = pickOffer(node.offers);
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
        if (/SalePrice/i.test(priceType)) {
          price = value;
        } else if (/ListPrice|RegularPrice/i.test(priceType)) {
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
