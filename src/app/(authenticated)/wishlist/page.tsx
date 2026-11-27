import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { listItemsByStatus } from "@/lib/db/items";
import { PasteBox } from "@/components/PasteBox";
import { ItemCard } from "@/components/ItemCard";
import { archiveItemAction } from "./actions";

export default async function WishlistPage() {
  const user = await requireUser();
  const db = await createClient();
  const items = await listItemsByStatus(db, user.id, "active");

  return (
    <div className="flex flex-col gap-6 py-4">
      <PasteBox />

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">
          Nothing here yet — paste a product link above to add your first item.
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              actionSlot={
                <form action={archiveItemAction}>
                  <input type="hidden" name="itemId" value={item.id} />
                  <button
                    type="submit"
                    className="text-sm text-gray-500 underline"
                  >
                    Archive
                  </button>
                </form>
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
