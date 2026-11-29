import type { AlertReason } from "@/lib/supabase/database.types";

const DROP_THRESHOLD = 0.95; // Alert when the new price is ≤95% of the baseline (a ≥5% drop).

export interface ShouldAlertInput {
  /** The price just read. Pass undefined/null when the page couldn't be read this time. */
  newPrice: number | null | undefined;
  /** items.last_alerted_best_price — null only for an item that's never had a price to compare against. */
  lastAlertedPrice: number | null;
  wasOnSale: boolean;
  isOnSale: boolean;
}

/**
 * The spec's price-drop rule, implemented exactly: alert when the new
 * price is at least 5% below the last price we alerted on (or the price
 * recorded when the item was added — that's what seeds
 * `last_alerted_best_price` in the first place, so there's nothing
 * special-cased here for "first check"), or when the item just became on
 * sale having not been before.
 */
export function shouldAlert(input: ShouldAlertInput): AlertReason | null {
  if (input.newPrice == null) return null; // Nothing to compare without a price.

  if (input.lastAlertedPrice != null && input.newPrice <= input.lastAlertedPrice * DROP_THRESHOLD) {
    return "drop_5pct";
  }

  if (!input.wasOnSale && input.isOnSale) {
    return "on_sale";
  }

  return null;
}
