import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { listItemsByStatus } from "@/lib/db/items";
import { listUnseenAlerts } from "@/lib/db/alerts";
import { PasteBox } from "@/components/PasteBox";
import { PriceDropBanner } from "@/components/PriceDropBanner";
import { Clothesline } from "@/components/clothesline/Clothesline";
import { mapToClotheslineItem } from "@/components/clothesline/mapToClotheslineItem";

export default async function WishlistPage() {
  const user = await requireUser();
  const db = await createClient();
  const [items, unseenAlerts] = await Promise.all([
    listItemsByStatus(db, user.id, "active"),
    listUnseenAlerts(db, user.id),
  ]);
  const itemIdsWithUnseenDrop = new Set(unseenAlerts.map((alert) => alert.item_id));

  const clotheslineItems = items.map((item) =>
    mapToClotheslineItem(item, itemIdsWithUnseenDrop.has(item.id)),
  );

  return (
    <div className="-mx-4 flex flex-col gap-6 bg-[var(--color-bg)] px-4 py-4">
      <h1 className="font-heading text-3xl font-semibold text-[var(--color-ink)]">Your wishlist</h1>

      <PriceDropBanner count={unseenAlerts.length} />

      <PasteBox />

      <Clothesline items={clotheslineItems} />
    </div>
  );
}
