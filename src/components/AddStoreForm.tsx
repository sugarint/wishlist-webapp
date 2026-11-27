"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  addStoreManuallyAction,
} from "@/app/(authenticated)/item/[id]/actions";
import type { ActionResult } from "@/app/(authenticated)/wishlist/actions";

export function AddStoreForm({ itemId }: { itemId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    addStoreManuallyAction,
    null,
  );

  useEffect(() => {
    if (state && "success" in state) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="itemId" value={itemId} />
      <label htmlFor="store-url" className="text-sm font-medium">
        Add another store
      </label>
      <div className="flex gap-2">
        <input
          id="store-url"
          type="url"
          name="url"
          required
          placeholder="Paste a product link…"
          disabled={pending}
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {state && "error" in state ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
