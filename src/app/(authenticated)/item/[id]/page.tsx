import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { getItemWithListings } from "@/lib/db/items";
import { NoteEditor } from "@/components/NoteEditor";
import { ManualPriceInput } from "@/components/ManualPriceInput";
import { AddStoreForm } from "@/components/AddStoreForm";
import { archiveItemAction } from "@/app/(authenticated)/wishlist/actions";
import { unarchiveItemAction } from "@/app/(authenticated)/archive/actions";
import { removeListingAction } from "./actions";
import { formatPrice } from "@/lib/format";

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const db = await createClient();
  const item = await getItemWithListings(db, user.id, id);

  if (!item) notFound();

  const pricedListings = item.listings.filter((l) => l.price != null);
  const bestPrice = pricedListings.length
    ? Math.min(...pricedListings.map((l) => l.price!))
    : null;

  return (
    <div className="flex flex-col gap-6 py-4">
      <Link href="/wishlist" className="text-sm text-gray-500">
        ← Back to wishlist
      </Link>

      <div className="flex gap-4">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt=""
            className="h-24 w-24 flex-shrink-0 rounded-md bg-gray-100 object-cover"
          />
        ) : null}
        <div>
          <h1 className="text-lg font-semibold">{item.title}</h1>
          {item.brand ? <p className="text-sm text-gray-600">{item.brand}</p> : null}
        </div>
      </div>

      <NoteEditor itemId={item.id} initialNote={item.note} />

      <div>
        <h2 className="mb-2 text-sm font-semibold text-gray-700">
          Stores ({item.listings.length})
        </h2>
        <ul className="flex flex-col gap-3">
          {item.listings.map((listing) => {
            const isBest = bestPrice !== null && listing.price === bestPrice;
            return (
              <li
                key={listing.id}
                className={`rounded-md border p-3 ${
                  isBest ? "border-green-600 bg-green-50" : "border-gray-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={listing.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate font-medium"
                    >
                      {listing.store_name}
                    </a>
                    <p className="text-sm">
                      {listing.price != null ? (
                        <span className={isBest ? "font-semibold text-green-700" : ""}>
                          {formatPrice(listing.price, listing.currency)}
                        </span>
                      ) : (
                        <span className="text-gray-500">Price unknown</span>
                      )}
                      {listing.on_sale ? (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">
                          Sale
                        </span>
                      ) : null}
                      {listing.in_stock === false ? (
                        <span className="ml-2 text-xs text-red-600">Out of stock</span>
                      ) : null}
                    </p>
                    {!listing.last_check_ok ? (
                      <p className="text-xs text-gray-400">
                        Couldn&apos;t read this page
                        {listing.last_checked_at
                          ? ` — last checked ${new Date(listing.last_checked_at).toLocaleDateString("en-GB")}`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                  <form action={removeListingAction}>
                    <input type="hidden" name="listingId" value={listing.id} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <button
                      type="submit"
                      className="whitespace-nowrap text-xs text-gray-500 underline"
                    >
                      Not the same item?
                    </button>
                  </form>
                </div>
                {listing.price == null ? (
                  <ManualPriceInput listingId={listing.id} />
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      <AddStoreForm itemId={item.id} />

      <form action={item.status === "active" ? archiveItemAction : unarchiveItemAction}>
        <input type="hidden" name="itemId" value={item.id} />
        <button type="submit" className="text-sm text-gray-500 underline">
          {item.status === "active" ? "Archive" : "Unarchive"}
        </button>
      </form>
    </div>
  );
}
