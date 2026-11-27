import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { listItemsByStatus } from "@/lib/db/items";
import { ItemCard } from "@/components/ItemCard";
import { unarchiveItemAction } from "./actions";

export default async function ArchivePage() {
  const user = await requireUser();
  const db = await createClient();
  const items = await listItemsByStatus(db, user.id, "archived");

  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-lg font-semibold">Archive</h1>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No archived items.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              actionSlot={
                <form action={unarchiveItemAction}>
                  <input type="hidden" name="itemId" value={item.id} />
                  <button
                    type="submit"
                    className="text-sm text-gray-500 underline"
                  >
                    Unarchive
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
