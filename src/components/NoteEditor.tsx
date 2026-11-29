"use client";

import { useActionState, useState } from "react";
import {
  updateNoteAction,
  type ActionResult,
} from "@/app/(authenticated)/wishlist/actions";

export function NoteEditor({
  itemId,
  initialNote,
}: {
  itemId: string;
  initialNote: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    async (_prev, formData) => {
      const result = await updateNoteAction(formData);
      if ("success" in result) setEditing(false);
      return result;
    },
    null,
  );

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-left text-sm text-[var(--color-ink)]"
      >
        {initialNote ? (
          <span>{initialNote}</span>
        ) : (
          <span className="italic text-[var(--color-ink-muted)]">Add a note…</span>
        )}
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="itemId" value={itemId} />
      <textarea
        name="note"
        defaultValue={initialNote ?? ""}
        maxLength={280}
        rows={2}
        autoFocus
        placeholder="size 8, the green one…"
        disabled={pending}
        className="rounded-md border border-[var(--color-border)] px-2 py-1 text-sm text-[var(--color-ink)]"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="text-sm font-medium text-[var(--color-ink)] underline disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-sm text-[var(--color-ink-muted)]"
        >
          Cancel
        </button>
        {state && "error" in state ? (
          <span className="text-sm text-red-600">{state.error}</span>
        ) : null}
      </div>
    </form>
  );
}
