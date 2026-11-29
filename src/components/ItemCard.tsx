import type { ReactNode } from "react";
import type { ItemWithListings } from "@/lib/supabase/database.types";
import { formatPrice } from "@/lib/format";
import { NoteEditor } from "./NoteEditor";
import { ManualPriceInput } from "./ManualPriceInput";

export function ItemCard({
  item,
  actionSlot,
  hasUnseenDrop = false,
}: {
  item: ItemWithListings;
  actionSlot: ReactNode;
  /** Shows a small "Price drop" tag until the user dismisses the banner. */
  hasUnseenDrop?: boolean;
}) {
  // One link per item: whatever the user pasted is the only thing tracked.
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
            ) : (
              <span className="text-gray-400"> · price unknown</span>
            )}
            {listing.on_sale ? (
              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">
                Sale
              </span>
            ) : null}
            {hasUnseenDrop ? (
              <span className="ml-2 rounded bg-green-100 px-1.5 py-0.5 text-xs font-medium text-green-800">
                Price drop
              </span>
            ) : null}
          </p>
        ) : null}

        {listing && listing.price == null ? (
          <ManualPriceInput listingId={listing.id} />
        ) : null}

        {listing && !listing.last_check_ok ? (
          <p className="text-xs text-gray-400">
            Couldn&apos;t read this page
            {listing.last_checked_at
              ? ` — last checked ${new Date(listing.last_checked_at).toLocaleDateString("en-GB")}`
              : ""}
          </p>
        ) : null}

        <div className="mt-2">
          <NoteEditor itemId={item.id} initialNote={item.note} />
        </div>
      </div>

      <div className="flex-shrink-0 self-start">{actionSlot}</div>
    </li>
  );
}
