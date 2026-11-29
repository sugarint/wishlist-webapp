// Hand-written types for the tables the app touches. api_usage was dropped
// along with store discovery (see the "_drop_api_usage" migration). Keep
// this in sync with supabase/migrations/*.sql.

export type ItemStatus = "active" | "archived";
export type ListingSource = "pasted" | "serpapi" | "manual";
export type AlertReason = "drop_5pct" | "on_sale";

export interface ProfileRow {
  id: string;
  display_name: string | null;
  email: string | null;
  region: string;
  currency: string;
  email_alerts: boolean;
  share_slug: string;
  last_seen_at: string | null;
  created_at: string;
}

export interface ItemRow {
  id: string;
  user_id: string;
  title: string;
  brand: string | null;
  gtin: string | null;
  image_url: string | null;
  source_url: string;
  note: string | null;
  status: ItemStatus;
  last_alerted_best_price: number | null;
  created_at: string;
  updated_at: string;
}

export interface ItemInsert {
  user_id: string;
  title: string;
  brand?: string | null;
  gtin?: string | null;
  image_url?: string | null;
  source_url: string;
  note?: string | null;
  status?: ItemStatus;
  /** Seeds the price-drop baseline to "the price when you added it", per the spec. */
  last_alerted_best_price?: number | null;
}

export interface ListingRow {
  id: string;
  item_id: string;
  store_name: string;
  url: string;
  price: number | null;
  original_price: number | null;
  currency: string | null;
  on_sale: boolean;
  in_stock: boolean | null;
  source: ListingSource;
  last_checked_at: string | null;
  last_check_ok: boolean;
  created_at: string;
}

export interface ListingInsert {
  item_id: string;
  store_name: string;
  url: string;
  price?: number | null;
  original_price?: number | null;
  currency?: string | null;
  on_sale?: boolean;
  in_stock?: boolean | null;
  source?: ListingSource;
  last_checked_at?: string | null;
  last_check_ok?: boolean;
}

export interface PriceHistoryRow {
  id: string;
  listing_id: string;
  price: number | null;
  original_price: number | null;
  on_sale: boolean;
  checked_at: string;
}

export interface PriceHistoryInsert {
  listing_id: string;
  price?: number | null;
  original_price?: number | null;
  on_sale?: boolean;
}

/** An item joined with its listings, as returned by the /wishlist and /archive queries. */
export interface ItemWithListings extends ItemRow {
  listings: ListingRow[];
}

export interface AlertRow {
  id: string;
  user_id: string;
  item_id: string;
  listing_id: string;
  old_price: number | null;
  new_price: number | null;
  reason: AlertReason;
  seen: boolean;
  emailed: boolean;
  created_at: string;
}

export interface AlertInsert {
  user_id: string;
  item_id: string;
  listing_id: string;
  old_price?: number | null;
  new_price?: number | null;
  reason: AlertReason;
}

/**
 * An active item with its one listing and its owner's email prefs — what
 * the daily price-check job (src/app/api/cron/check-prices) reads, across
 * every user at once via the service-role client.
 */
export interface ItemForTracking extends ItemRow {
  listings: ListingRow[];
  profiles: { email: string | null; email_alerts: boolean } | null;
}
