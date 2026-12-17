"use client";

import { useActionState, useState } from "react";
import { deleteSearchNow, type LifecycleState } from "../searches/[id]/lifecycle";

/** Admin-only delete with a typed confirmation. */
export function DeleteSearchButton({ searchId, district }: { searchId: string; district: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<LifecycleState, FormData>(deleteSearchNow, {});

  if (!open) {
    return (
      <button type="button" className="btn danger small" onClick={() => setOpen(true)} aria-label={`Delete ${district}`}>
        Delete
      </button>
    );
  }

  return (
    <form action={action} className="confirm-delete">
      <input type="hidden" name="search_id" value={searchId} />
      <p>
        Permanently delete <b>{district}</b> and all of its responses and reports? This can&apos;t be undone. Type <b>delete</b> to
        confirm.
      </p>
      <div className="copy-row">
        <input type="text" name="confirm" aria-label='Type "delete" to confirm' autoComplete="off" autoFocus />
        <button className="btn danger small" type="submit" disabled={pending}>
          {pending ? "Deleting…" : "Delete"}
        </button>
        <button type="button" className="btn ghost small" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
