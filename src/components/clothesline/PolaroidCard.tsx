import { formatPrice } from "@/lib/format";
import type { ClotheslineItem } from "./types";

/**
 * The card's front face — per card-sketch.HEIC: photo, name/brand, and a
 * bottom price row. On sale, the row becomes original-struck-through →
 * sale-price-in-red (e.g. "£100 → £49") instead of a plain price.
 */
export function PolaroidCard({ item }: { item: ClotheslineItem }) {
  return (
    <div
      className="flex h-full w-full flex-col bg-white p-2.5 pb-3"
      style={{
        borderRadius: "var(--radius-card)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="aspect-square w-full overflow-hidden rounded-[calc(var(--radius-card)-6px)] bg-[var(--color-surface-muted)]">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" draggable={false} />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--color-ink-muted)]">
            <span className="font-heading text-2xl font-semibold">?</span>
          </div>
        )}
      </div>

      <div className="mt-2 flex-1">
        <p className="truncate text-sm font-medium text-[var(--color-ink)]">{item.title}</p>
        {item.brand ? (
          <p className="truncate text-xs text-[var(--color-ink-muted)]">{item.brand}</p>
        ) : null}
      </div>

      <div className="mt-1.5 flex items-end justify-between">
        <PriceRow item={item} />
        <span aria-hidden className="text-[var(--color-ink-muted)]">
          →
        </span>
      </div>
    </div>
  );
}

function PriceRow({ item }: { item: ClotheslineItem }) {
  if (item.price == null) {
    return <span className="text-xs text-[var(--color-ink-muted)]">price unknown</span>;
  }

  if (item.onSale && item.originalPrice != null && item.originalPrice > item.price) {
    return (
      <span className="text-sm font-semibold">
        <span className="text-[var(--color-ink-muted)] line-through">
          {formatPrice(item.originalPrice, item.currency)}
        </span>{" "}
        <span style={{ color: "var(--color-sale)" }}>{formatPrice(item.price, item.currency)}</span>
      </span>
    );
  }

  return <span className="text-sm font-semibold text-[var(--color-ink)]">{formatPrice(item.price, item.currency)}</span>;
}
