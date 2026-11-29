import { dismissPriceDropBannerAction } from "@/app/(authenticated)/wishlist/actions";

export function PriceDropBanner({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <div
      className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm"
      style={{ background: "#f0f7f0", borderColor: "#cfe3cf", color: "#2f5f2f" }}
    >
      <span>
        {count === 1 ? "1 price drop" : `${count} price drops`} since your last visit.
      </span>
      <form action={dismissPriceDropBannerAction}>
        <button type="submit" className="font-medium underline">
          Dismiss
        </button>
      </form>
    </div>
  );
}
