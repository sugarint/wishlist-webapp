import { describe, expect, it } from "vitest";
import { shouldAlert } from "./shouldAlert";

describe("shouldAlert", () => {
  it("alerts drop_5pct when the price falls exactly 5%", () => {
    const reason = shouldAlert({
      newPrice: 95,
      lastAlertedPrice: 100,
      wasOnSale: false,
      isOnSale: false,
    });

    expect(reason).toBe("drop_5pct");
  });

  it("alerts drop_5pct for a bigger drop too", () => {
    const reason = shouldAlert({
      newPrice: 60,
      lastAlertedPrice: 100,
      wasOnSale: false,
      isOnSale: false,
    });

    expect(reason).toBe("drop_5pct");
  });

  it("doesn't alert for a drop smaller than 5%", () => {
    const reason = shouldAlert({
      newPrice: 97,
      lastAlertedPrice: 100,
      wasOnSale: false,
      isOnSale: false,
    });

    expect(reason).toBeNull();
  });

  it("doesn't alert when the price went up", () => {
    const reason = shouldAlert({
      newPrice: 110,
      lastAlertedPrice: 100,
      wasOnSale: false,
      isOnSale: false,
    });

    expect(reason).toBeNull();
  });

  it("alerts on_sale when the item just became on sale (even with the same price)", () => {
    const reason = shouldAlert({
      newPrice: 100,
      lastAlertedPrice: 100,
      wasOnSale: false,
      isOnSale: true,
    });

    expect(reason).toBe("on_sale");
  });

  it("doesn't alert again for a sale that was already flagged last time", () => {
    const reason = shouldAlert({
      newPrice: 100,
      lastAlertedPrice: 100,
      wasOnSale: true,
      isOnSale: true,
    });

    expect(reason).toBeNull();
  });

  it("prefers drop_5pct as the reason when both conditions fire at once", () => {
    const reason = shouldAlert({
      newPrice: 50,
      lastAlertedPrice: 100,
      wasOnSale: false,
      isOnSale: true,
    });

    expect(reason).toBe("drop_5pct");
  });

  it("never alerts when there's no price to compare (page unreadable this time)", () => {
    expect(
      shouldAlert({ newPrice: null, lastAlertedPrice: 100, wasOnSale: false, isOnSale: false }),
    ).toBeNull();
    expect(
      shouldAlert({
        newPrice: undefined,
        lastAlertedPrice: 100,
        wasOnSale: false,
        isOnSale: false,
      }),
    ).toBeNull();
  });

  it("can't evaluate a price drop with no baseline, but on_sale still works", () => {
    expect(
      shouldAlert({ newPrice: 50, lastAlertedPrice: null, wasOnSale: false, isOnSale: false }),
    ).toBeNull();
    expect(
      shouldAlert({ newPrice: 50, lastAlertedPrice: null, wasOnSale: false, isOnSale: true }),
    ).toBe("on_sale");
  });
});
