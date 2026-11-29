import { describe, expect, it } from "vitest";
import { buildDigestEmail } from "./buildDigestEmail";

describe("buildDigestEmail", () => {
  it("builds a singular subject and an old → new price line for one drop", () => {
    const email = buildDigestEmail([
      {
        itemTitle: "Wireless Kettle",
        oldPrice: 59.99,
        newPrice: 44.99,
        currency: "GBP",
        url: "https://store.example/kettle",
      },
    ]);

    expect(email.subject).toBe("1 price drop on your wishlist");
    expect(email.html).toContain("Wireless Kettle");
    expect(email.html).toContain("£59.99");
    expect(email.html).toContain("£44.99");
    expect(email.html).toContain("https://store.example/kettle");
  });

  it("pluralizes the subject for more than one drop", () => {
    const email = buildDigestEmail([
      { itemTitle: "A", oldPrice: 10, newPrice: 9, currency: "GBP", url: "https://a.example" },
      { itemTitle: "B", oldPrice: 20, newPrice: 15, currency: "GBP", url: "https://b.example" },
    ]);

    expect(email.subject).toBe("2 price drops on your wishlist");
  });

  it("says 'now on sale' when there's no old price to compare (a fresh on_sale flag with no baseline)", () => {
    const email = buildDigestEmail([
      { itemTitle: "Item", oldPrice: null, newPrice: null, currency: null, url: "https://x.example" },
    ]);

    expect(email.html).toContain("now on sale");
  });

  it("escapes HTML in the item title", () => {
    const email = buildDigestEmail([
      {
        itemTitle: "<script>alert(1)</script>",
        oldPrice: null,
        newPrice: 10,
        currency: "GBP",
        url: "https://x.example",
      },
    ]);

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });
});
