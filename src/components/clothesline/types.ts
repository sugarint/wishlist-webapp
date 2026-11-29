/**
 * What the clothesline UI actually needs to render — deliberately not
 * `ItemWithListings`/`ListingRow` straight from the DB. `mapToClotheslineItem`
 * (in mapToClotheslineItem.ts) is the one place that bridges the two, so
 * everything under components/clothesline/ stays presentational with zero
 * Supabase imports.
 */
export interface ClotheslineItem {
  id: string;
  title: string;
  brand: string | null;
  imageUrl: string | null;
  price: number | null;
  originalPrice: number | null;
  currency: string | null;
  onSale: boolean;
  retailer: string;
  url: string;
  note: string | null;
  lastCheckedAt: string | null;
  lastCheckOk: boolean;
  /** An unseen price-drop alert for this item — per card-sketch.HEIC,
   * shows the same peg sticker as onSale ("add a star/heart sticker to
   * the hanger pin to indicate sale price detected / price drop"). */
  hasUnseenDrop: boolean;
}

/** The knobs /playground exposes; Clothesline hard-codes sensible defaults for real use. */
export interface ClotheslinePhysics {
  /** Spring stiffness for the snap-to-centre settle. */
  stiffness: number;
  /** Spring damping for the snap-to-centre settle. */
  damping: number;
  /** Base string sag in px (before any drag-speed overshoot). */
  sag: number;
  /** Multiplier on how far cards swing in response to drag speed. */
  swing: number;
}

export const DEFAULT_PHYSICS: ClotheslinePhysics = {
  stiffness: 240,
  damping: 20,
  sag: 26,
  swing: 1,
};
