import { describe, expect, it } from "vitest";
import { filterPlausibleOffers } from "./filterPlausibleOffers";
import type { ExtractedProduct } from "@/lib/extract";
import type { DiscoveredOffer } from "./types";

function product(overrides: Partial<ExtractedProduct>): ExtractedProduct {
  return { title: "Some Product", onSale: false, availability: "unknown", ...overrides };
}

function offer(overrides: Partial<DiscoveredOffer>): DiscoveredOffer {
  return { storeName: "Store", url: "https://store.example/p", onSale: false, ...overrides };
}

describe("filterPlausibleOffers", () => {
  it("drops offers whose title doesn't mention the known brand at all", () => {
    // Found via real testing: a noisy SerpApi response for a SKIMS bra
    // included completely unrelated brands at a glance-plausible price.
    const offers = [
      offer({ storeName: "SKIMS", title: "SKIMS Ultimate Teardrop Push-Up Bra" }),
      offer({ storeName: "Victoria's Secret", title: "Victoria's Secret Lightly Lined Demi Bra" }),
      offer({ storeName: "M&S", title: "Body By M&S Women's Flexifit Full Cup Bra" }),
    ];

    const result = filterPlausibleOffers(offers, product({ brand: "SKIMS" }));

    expect(result).toHaveLength(1);
    expect(result[0].storeName).toBe("SKIMS");
  });

  it("matches the brand case-insensitively", () => {
    const offers = [offer({ title: "skims ultimate teardrop push-up bra" })];

    const result = filterPlausibleOffers(offers, product({ brand: "SKIMS" }));

    expect(result).toHaveLength(1);
  });

  it("accepts everything when there's no brand to check against", () => {
    const offers = [
      offer({ title: "Anything" }),
      offer({ storeName: "No Title Store" }), // title omitted entirely
    ];

    const result = filterPlausibleOffers(offers, product({}));

    expect(result).toHaveLength(2);
  });

  it("doesn't penalize an offer with no title field rather than guessing it's wrong", () => {
    const offers = [offer({ storeName: "No Title Store" })];

    const result = filterPlausibleOffers(offers, product({ brand: "SKIMS" }));

    expect(result).toHaveLength(1);
  });
});
