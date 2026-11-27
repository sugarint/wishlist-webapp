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
        className="text-left text-sm text-gray-600"
      >
        {initialNote ? (
          <span>{initialNote}</span>
        ) : (
          <span className="italic text-gray-400">Add a note…</span>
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
        className="rounded-md border border-gray-300 px-2 py-1 text-sm"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="text-sm font-medium text-gray-900 underline disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-sm text-gray-500"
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
