"use client";

import { useTransition } from "react";
import { formatPrice } from "@/lib/format";
import { NoteEditor } from "@/components/NoteEditor";
import { archiveItemAction, deleteItemAction } from "@/app/(authenticated)/wishlist/actions";
import type { ClotheslineItem } from "./types";

/**
 * The card's "back" / detail face — per card-sketch.HEIC, following your
 * written correction (one retailer, not the sketch's leftover two).
 */
export function ItemDetailCard({
  item,
  onClose,
}: {
  item: ClotheslineItem;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const percentOff =
    item.onSale && item.price != null && item.originalPrice != null && item.originalPrice > item.price
      ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
      : null;

  function handleArchive() {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("itemId", item.id);
      await archiveItemAction(formData);
      onClose();
    });
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${item.title}"? This can't be undone.`)) return;
    startTransition(async () => {
      await deleteItemAction(item.id);
      onClose();
    });
  }

  return (
    <div
      className="flex h-full w-full flex-col gap-3 overflow-y-auto bg-white p-4"
      style={{ borderRadius: "var(--radius-card)", boxShadow: "var(--shadow-card)" }}
    >
      <div className="flex items-start gap-3">
        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-[var(--color-surface-muted)]">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0">
          <p className="font-heading text-xl font-semibold leading-tight text-[var(--color-ink)]">{item.title}</p>
          {item.brand ? <p className="text-sm text-[var(--color-ink-muted)]">{item.brand}</p> : null}
          <p className="text-sm text-[var(--color-ink-muted)]">{item.retailer}</p>
        </div>
      </div>

      <div>
        {item.price == null ? (
          <p className="text-sm text-[var(--color-ink-muted)]">Price unknown</p>
        ) : percentOff != null ? (
          <p className="text-lg">
            <span className="text-[var(--color-ink-muted)] line-through">
              {formatPrice(item.originalPrice!, item.currency)}
            </span>{" "}
            <span className="font-semibold" style={{ color: "var(--color-sale)" }}>
              {formatPrice(item.price, item.currency)}
            </span>{" "}
            <span className="text-sm font-medium" style={{ color: "var(--color-sale)" }}>
              ({percentOff}% off)
            </span>
          </p>
        ) : (
          <p className="text-lg font-semibold text-[var(--color-ink)]">
            {formatPrice(item.price, item.currency)}
          </p>
        )}
      </div>

      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className="rounded-md px-4 py-2.5 text-center text-sm font-semibold text-white"
        style={{ background: "var(--color-ink)" }}
      >
        Shop at {item.retailer} →
      </a>

      <NoteEditor itemId={item.id} initialNote={item.note} />

      <p className="text-xs text-[var(--color-ink-muted)]">
        {item.lastCheckOk
          ? item.lastCheckedAt
            ? `Last checked ${new Date(item.lastCheckedAt).toLocaleDateString("en-GB")}`
            : null
          : `Couldn't read this page${
              item.lastCheckedAt
                ? ` — last checked ${new Date(item.lastCheckedAt).toLocaleDateString("en-GB")}`
                : ""
            }`}
      </p>

      <div className="mt-auto flex items-center gap-4 pt-2">
        <button
          type="button"
          onClick={handleArchive}
          disabled={isPending}
          className="text-sm text-[var(--color-ink-muted)] underline disabled:opacity-50"
        >
          Archive
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="text-sm underline disabled:opacity-50"
          style={{ color: "var(--color-sale)" }}
        >
          Delete
        </button>
        <button
          type="button"
          onClick={onClose}
          className="ml-auto text-sm text-[var(--color-ink-muted)]"
        >
          Close
        </button>
      </div>
    </div>
  );
}
