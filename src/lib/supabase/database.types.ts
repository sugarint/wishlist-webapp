// Hand-written types for the tables this build step touches. Not every
// column/table in docs/SPEC.md's data model is represented yet (alerts and
// api_usage are used starting in later build steps). Keep this in sync with
// supabase/migrations/*.sql.

export type ItemStatus = "active" | "archived";
export type ListingSource = "pasted" | "serpapi" | "manual";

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
