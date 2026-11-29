"use client";

import { useActionState, useEffect, useRef } from "react";
import { addItemAction, type ActionResult } from "@/app/(authenticated)/wishlist/actions";

export function PasteBox() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    addItemAction,
    null,
  );

  useEffect(() => {
    if (state && "success" in state) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          type="url"
          name="url"
          required
          placeholder="Paste a product link…"
          disabled={pending}
          className="flex-1 rounded-md border border-[var(--color-paper-dot)] bg-white px-3 py-2 text-sm text-[var(--color-ink)] disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          style={{ background: "var(--color-ink)" }}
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
