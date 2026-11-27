import { describe, expect, it } from "vitest";
import { buildSearchQuery } from "./buildSearchQuery";
import type { ExtractedProduct } from "@/lib/extract";

function product(overrides: Partial<ExtractedProduct>): ExtractedProduct {
  return {
    title: "Some Product",
    onSale: false,
    availability: "unknown",
    ...overrides,
  };
}

describe("buildSearchQuery", () => {
  it("appends the GTIN as a trailing token rather than searching on it alone", () => {
    const query = buildSearchQuery(
      product({
        title: "SKIMS Ultimate Teardrop Push-Up Bra | Clay",
        brand: "SKIMS",
        gtin: "198310611099",
      }),
    );

    expect(query).toBe("SKIMS Ultimate Teardrop Push-Up Bra Clay 198310611099");
  });

  it("doesn't duplicate the brand when the title already starts with it", () => {
    // Found via real testing: "SKIMS SKIMS Ultimate Teardrop…" (from
    // naively prepending brand) returned unrelated sports-bra results —
    // Google Shopping seems to penalize the repeated leading word.
    const query = buildSearchQuery(
      product({ title: "SKIMS Ultimate Teardrop Push-Up Bra", brand: "SKIMS" }),
    );

    expect(query).toBe("SKIMS Ultimate Teardrop Push-Up Bra");
  });

  it("prepends the brand when the title doesn't already mention it", () => {
    const query = buildSearchQuery(
      product({ title: "Wireless Kettle", brand: "Kettlestone" }),
    );

    expect(query).toBe("Kettlestone Wireless Kettle");
  });

  it("strips Shopify-style pipe separators from the title", () => {
    const query = buildSearchQuery(product({ title: "Teardrop Bra | Clay | 34B" }));

    expect(query).toBe("Teardrop Bra Clay 34B");
  });

  it("works with just a title when brand and gtin are both missing", () => {
    const query = buildSearchQuery(product({ title: "Wide Leg Tailored Twill Trousers" }));

    expect(query).toBe("Wide Leg Tailored Twill Trousers");
  });

  it("title-cases a shouting-case (ALL CAPS) title and brand", () => {
    // Found via real testing: the identical query differing only in case
    // ("SKIMS ULTIMATE TEARDROP..." vs "SKIMS Ultimate Teardrop...")
    // returned unrelated bras from random brands in the former and
    // correctly SKIMS-branded results in the latter.
    const query = buildSearchQuery(
      product({
        title: "SKIMS ULTIMATE TEARDROP PUSH-UP BRA | CLAY",
        brand: "SKIMS",
        gtin: "198310611099",
      }),
    );

    expect(query).toBe("Skims Ultimate Teardrop Push-up Bra Clay 198310611099");
  });

  it("leaves ordinary mixed-case text alone (doesn't mangle things like model numbers)", () => {
    const query = buildSearchQuery(
      product({ title: "AirPods Pro 2nd Generation", brand: "Apple" }),
    );

    expect(query).toBe("Apple AirPods Pro 2nd Generation");
  });
});
