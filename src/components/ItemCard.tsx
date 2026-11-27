import type { ReactNode } from "react";
import type { ItemWithListings } from "@/lib/supabase/database.types";
import { NoteEditor } from "./NoteEditor";
import { ManualPriceInput } from "./ManualPriceInput";

export function ItemCard({
  item,
  actionSlot,
}: {
  item: ItemWithListings;
  actionSlot: ReactNode;
}) {
  // Step 1 only ever saves one (pasted) listing per item; multi-store
  // discovery is a later build step.
  const listing = item.listings[0];

  return (
    <li className="flex gap-3 border-b border-gray-200 py-4">
      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
        {item.image_url ? (
          // Remote images come from arbitrary stores the user pastes, so
          // next/image's domain allowlist isn't practical here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <a
          href={listing?.url ?? item.source_url}
          target="_blank"
          rel="noreferrer"
          className="block truncate font-medium"
        >
          {item.title}
        </a>

        {listing ? (
          <p className="text-sm text-gray-600">
            {listing.store_name}
            {listing.price != null ? (
              <> · {formatPrice(listing.price, listing.currency)}</>
            ) : null}
          </p>
        ) : null}

        {listing && listing.price == null ? (
          <ManualPriceInput listingId={listing.id} />
        ) : null}

        {!listing || listing.last_check_ok ? null : (
          <p className="text-xs text-gray-400">
            Couldn&apos;t read this page — last checked{" "}
            {listing.last_checked_at
              ? new Date(listing.last_checked_at).toLocaleDateString("en-GB")
              : "never"}
          </p>
        )}

        <div className="mt-2">
          <NoteEditor itemId={item.id} initialNote={item.note} />
        </div>
      </div>

      <div className="flex-shrink-0 self-start">{actionSlot}</div>
    </li>
  );
}

function formatPrice(price: number, currency: string | null): string {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency ?? "GBP",
    }).format(price);
  } catch {
    return `${currency ?? ""} ${price.toFixed(2)}`.trim();
  }
}
