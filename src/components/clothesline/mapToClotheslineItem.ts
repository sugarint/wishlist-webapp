import type { ItemWithListings } from "@/lib/supabase/database.types";
import type { ClotheslineItem } from "./types";

/**
 * The one place that bridges DB rows to what the clothesline UI actually
 * needs — everything under components/clothesline/ stays presentational,
 * with zero Supabase imports, per the "keep data logic separate" brief.
 */
export function mapToClotheslineItem(
  item: ItemWithListings,
  hasUnseenDrop = false,
): ClotheslineItem {
  const listing = item.listings[0];

  return {
    id: item.id,
    title: item.title,
    brand: item.brand,
    imageUrl: item.image_url,
    price: listing?.price ?? null,
    originalPrice: listing?.original_price ?? null,
    currency: listing?.currency ?? null,
    onSale: listing?.on_sale ?? false,
    retailer: listing?.store_name ?? "Unknown store",
    url: listing?.url ?? item.source_url,
    note: item.note,
    lastCheckedAt: listing?.last_checked_at ?? null,
    lastCheckOk: listing?.last_check_ok ?? false,
    hasUnseenDrop,
  };
}
