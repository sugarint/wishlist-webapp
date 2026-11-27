"use client";

import { useActionState } from "react";
import {
  setManualPriceAction,
  type ActionResult,
} from "@/app/(authenticated)/wishlist/actions";

export function ManualPriceInput({ listingId }: { listingId: string }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    (_prev, formData) => setManualPriceAction(formData),
    null,
  );

  return (
    <form action={formAction} className="mt-1 flex items-center gap-2">
      <input type="hidden" name="listingId" value={listingId} />
      <span className="text-sm text-gray-500">Couldn&apos;t read the price —</span>
      <input
        type="number"
        name="price"
        step="0.01"
        min="0"
        required
        placeholder="0.00"
        disabled={pending}
        className="w-20 rounded-md border border-gray-300 px-2 py-1 text-sm"
      />
      <button
        type="submit"
        disabled={pending}
        className="text-sm font-medium text-gray-900 underline disabled:opacity-50"
      >
        Save
      </button>
      {state && "error" in state ? (
        <span className="text-sm text-red-600">{state.error}</span>
      ) : null}
    </form>
  );
}
