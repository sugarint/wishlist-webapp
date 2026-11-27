import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractProduct } from "./index";

function loadFixture(name: string): string {
  return readFileSync(join(import.meta.dirname, "fixtures", name), "utf-8");
}

describe("extractProduct", () => {
  it("prefers JSON-LD: bare Product with an offers array", () => {
    const html = loadFixture("jsonld-product.html");
    const result = extractProduct(html, "https://store.example/products/trail-shoe");

    expect(result.title).toBe("Trail Running Shoe");
    expect(result.brand).toBe("Northridge");
    expect(result.gtin).toBe("0012345678905");
    expect(result.image).toBe("https://store.example/images/trail-shoe.jpg");
    expect(result.price).toBe(89.99);
    expect(result.currency).toBe("GBP");
    expect(result.availability).toBe("in_stock");
    expect(result.onSale).toBe(false);
  });

  it("follows @graph into a nested Product and reads a CompoundPriceSpecification sale price", () => {
    const html = loadFixture("jsonld-graph-offers.html");
    const result = extractProduct(html, "https://store.example/product/wireless-kettle");

    expect(result.title).toBe("Wireless Kettle");
    expect(result.brand).toBe("Kettlestone");
    expect(result.gtin).toBe("5012345678900");
    expect(result.image).toBe("https://cdn.store.example/kettle-1.jpg");
    expect(result.price).toBe(44.99);
    expect(result.originalPrice).toBe(59.99);
    expect(result.currency).toBe("GBP");
    expect(result.availability).toBe("in_stock");
    expect(result.onSale).toBe(true);
  });

  it("resolves a ProductGroup's hasVariant to the specific variant the URL's ?variant= points at, and reads a StrikethroughPrice as the original price", () => {
    // Found via real testing on skims.com: a Shopify ProductGroup node
    // has no offers of its own — only a hasVariant array of per-size
    // Product nodes, each with its own gtin and offer. The real price is
    // on `offer.price`; `priceSpecification` with priceType
    // StrikethroughPrice is the pre-sale price being crossed out, not
    // the current one (the two were getting swapped before this fix).
    const html = loadFixture("jsonld-product-group.html");
    const result = extractProduct(
      html,
      "https://store.example/products/bra-clay?variant=222222",
    );

    expect(result.title).toBe("Teardrop Push-Up Bra | Clay");
    expect(result.brand).toBe("Example Shapewear");
    // The 34B variant's gtin, not the 30A one that's first in the array.
    expect(result.gtin).toBe("198310611099");
    expect(result.price).toBe(47.6);
    expect(result.originalPrice).toBe(68.0);
    expect(result.currency).toBe("GBP");
    expect(result.onSale).toBe(true);
  });

  it("falls back to the first variant with a usable offer when the URL has no matching ?variant=", () => {
    const html = loadFixture("jsonld-product-group.html");
    const result = extractProduct(html, "https://store.example/products/bra-clay");

    // Falls back to the first (30A) variant's gtin when nothing in the
    // URL narrows it down.
    expect(result.gtin).toBe("198310611358");
    expect(result.price).toBe(47.6);
  });

  it("falls back to Open Graph / product meta tags when there's no usable JSON-LD", () => {
    const html = loadFixture("opengraph-only.html");
    const result = extractProduct(html, "https://mugsandmore.example/products/ceramic-mug");

    expect(result.title).toBe("Ceramic Coffee Mug");
    expect(result.siteName).toBe("Mugs & More");
    expect(result.image).toBe("https://mugsandmore.example/img/mug.jpg");
    expect(result.price).toBe(9.99);
    expect(result.originalPrice).toBe(12.5);
    expect(result.currency).toBe("GBP");
    expect(result.availability).toBe("in_stock");
    expect(result.onSale).toBe(true);
  });

  it("falls back to the hostname when the page has no structured data and the URL slug has no words", () => {
    const html = loadFixture("broken.html");
    const result = extractProduct(html, "https://weird-store.example/p/123");

    expect(result.title).toBe("weird-store.example");
    expect(result.price).toBeUndefined();
    expect(result.onSale).toBe(false);
  });

  it("derives a readable title from the URL slug when the page couldn't be read at all (e.g. blocked by Cloudflare)", () => {
    // No HTML at all: addItemAction passes an empty string when fetchPage
    // throws (blocked store, timeout, etc.) rather than failing the add.
    const result = extractProduct(
      "",
      "https://www.peachyden.co.uk/products/kylie-button-top-graphite?variant=58220052742531",
    );

    expect(result.title).toBe("Kylie Button Top Graphite");
    expect(result.price).toBeUndefined();
    expect(result.onSale).toBe(false);
  });

  it("drops a trailing numeric product-ID segment from the slug-derived title", () => {
    // Found via real testing: cos.com blocks the read (Akamai, 403), and
    // its slugs end in a bare numeric SKU ("...-black-1248999001") that
    // would otherwise show up as a fake "word" in the fallback title.
    const result = extractProduct(
      "",
      "https://www.cos.com/en-gb/women/womenswear/trousers/wideleg/product/wide-leg-tailored-twill-trousers-black-1248999001",
    );

    expect(result.title).toBe("Wide Leg Tailored Twill Trousers Black");
  });

  it("uses the <title> tag when JSON-LD and Open Graph are both absent", () => {
    const html = "<html><head><title>Plain Title Page</title></head><body></body></html>";
    const result = extractProduct(html, "https://plain.example/item");

    expect(result.title).toBe("Plain Title Page");
  });
});
