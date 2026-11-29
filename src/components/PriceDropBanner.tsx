import { dismissPriceDropBannerAction } from "@/app/(authenticated)/wishlist/actions";

export function PriceDropBanner({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <div className="flex items-center justify-between rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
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
