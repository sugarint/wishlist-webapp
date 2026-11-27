import { describe, expect, it } from "vitest";
import { parseShoppingResults } from "./parse";

describe("parseShoppingResults", () => {
  it("prefers a direct merchant link, parses price/old_price, and flags a sale", () => {
    const offers = parseShoppingResults({
      shopping_results: [
        {
          position: 1,
          title: "Wireless Kettle",
          source: "Example Store",
          link: "https://store.example/kettle",
          product_link: "https://www.google.com/shopping/product/123",
          price: "£44.99",
          extracted_price: 44.99,
          old_price: "£59.99",
          extracted_old_price: 59.99,
        },
      ],
    });

    expect(offers).toEqual([
      {
        storeName: "Example Store",
        url: "https://store.example/kettle",
        title: "Wireless Kettle",
        price: 44.99,
        originalPrice: 59.99,
        currency: "GBP",
        onSale: true,
      },
    ]);
  });

  it("falls back to product_link when there's no direct merchant link (immersive-style result)", () => {
    const offers = parseShoppingResults({
      shopping_results: [
        {
          source: "Another Store",
          product_link: "https://www.google.com/shopping/product/456",
          extracted_price: 19.99,
        },
      ],
    });

    expect(offers).toHaveLength(1);
    expect(offers[0].url).toBe("https://www.google.com/shopping/product/456");
    expect(offers[0].onSale).toBe(false);
  });

  it("drops entries with no store name or no usable link at all", () => {
    const offers = parseShoppingResults({
      shopping_results: [
        { link: "https://store.example/a", extracted_price: 1 }, // no source
        { source: "No Link Store", extracted_price: 1 }, // no link or product_link
        { source: "Good Store", link: "https://store.example/b", extracted_price: 2 },
      ],
    });

    expect(offers).toHaveLength(1);
    expect(offers[0].storeName).toBe("Good Store");
  });

  it("returns every valid result uncapped (capping happens downstream, after relevance filtering)", () => {
    const shopping_results = Array.from({ length: 8 }, (_, i) => ({
      source: `Store ${i}`,
      link: `https://store${i}.example/product`,
      extracted_price: 10 + i,
    }));

    const offers = parseShoppingResults({ shopping_results });

    expect(offers).toHaveLength(8);
  });

  it("returns an empty array for a missing or malformed shopping_results field", () => {
    expect(parseShoppingResults({})).toEqual([]);
    expect(parseShoppingResults({ shopping_results: "not an array" })).toEqual([]);
    expect(parseShoppingResults(null)).toEqual([]);
  });
});
