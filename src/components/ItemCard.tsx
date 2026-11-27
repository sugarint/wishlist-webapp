import type { ReactNode } from "react";
import Link from "next/link";
import type { ItemWithListings } from "@/lib/supabase/database.types";
import { formatPrice } from "@/lib/format";
import { NoteEditor } from "./NoteEditor";

export function ItemCard({
  item,
  actionSlot,
}: {
  item: ItemWithListings;
  actionSlot: ReactNode;
}) {
  const pricedListings = item.listings.filter((l) => l.price != null);
  const bestPrice = pricedListings.length
    ? Math.min(...pricedListings.map((l) => l.price!))
    : null;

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
        <Link href={`/item/${item.id}`} className="block truncate font-medium">
          {item.title}
        </Link>

        {item.listings.length === 0 ? (
          <p className="text-sm text-gray-500">No stores yet</p>
        ) : (
          <ul className="mt-1 flex flex-col gap-0.5">
            {item.listings.map((listing) => {
              const isBest = bestPrice !== null && listing.price === bestPrice;
              return (
                <li key={listing.id} className="text-sm">
                  <a
                    href={listing.url}
                    target="_blank"
                    rel="noreferrer"
                    className={isBest ? "font-semibold text-green-700" : "text-gray-600"}
                  >
                    {listing.store_name}
                    {listing.price != null ? (
                      <> · {formatPrice(listing.price, listing.currency)}</>
                    ) : (
                      <span className="text-gray-400"> · price unknown</span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-1">
          <Link href={`/item/${item.id}`} className="text-xs text-gray-500 underline">
            Manage stores
          </Link>
        </div>

        <div className="mt-2">
          <NoteEditor itemId={item.id} initialNote={item.note} />
        </div>
      </div>

      <div className="flex-shrink-0 self-start">{actionSlot}</div>
    </li>
  );
}
