"use client";

import { useActionState, useState } from "react";
import { closeSearch, deleteSearchNow, reopenSearch, type LifecycleState } from "./lifecycle";

type Props = {
  searchId: string;
  status: string;
  canClose: boolean;
  isAdmin: boolean;
  deleteAfter: string;
  pendingCandidates: number;
};

export function LifecycleControls({ searchId, status, canClose, isAdmin, deleteAfter, pendingCandidates }: Props) {
  const [closeState, closeAction, closing] = useActionState<LifecycleState, FormData>(closeSearch, {});
  const [reopenState, reopenAction, reopening] = useActionState<LifecycleState, FormData>(reopenSearch, {});
  const [deleteState, deleteAction, deleting] = useActionState<LifecycleState, FormData>(deleteSearchNow, {});
  const [confirm, setConfirm] = useState<"close" | "delete" | null>(null);
  const closed = status === "closed";
  const msg = closeState.error || reopenState.error || deleteState.error;
  const ok = closeState.ok || reopenState.ok;

  return (
    <section className="card">
      <h2>{closed ? "Search closed" : "Close the search"}</h2>
      {msg && <p className="notice warn" role="alert">{msg}</p>}
      {ok && <p className="notice ok" role="status">{ok}</p>}

      {closed ? (
        <>
          <p className="lede" style={{ marginTop: 0 }}>
            Reports are frozen. This search&apos;s responses and reports will be deleted automatically on or after{" "}
            <b>{deleteAfter}</b>.
          </p>
          <div className="row-actions">
            <form action={reopenAction}>
              <input type="hidden" name="search_id" value={searchId} />
              <button className="btn ghost small" type="submit" disabled={reopening}>
                Reopen to fix a mistake
              </button>
            </form>
          </div>
        </>
      ) : (
        <>
          <p className="lede" style={{ marginTop: 0 }}>
            Closing freezes every report exactly as it stands, turns off any links still out, and starts the retention clock.
            {pendingCandidates > 0 && ` ${pendingCandidates} candidate${pendingCandidates === 1 ? " hasn't" : "s haven't"} submitted yet.`}
          </p>
          {!canClose ? (
            <p className="lede" style={{ margin: 0 }}>Available once the board round is closed.</p>
          ) : confirm === "close" ? (
            <form action={closeAction} onSubmit={() => setConfirm(null)}>
              <input type="hidden" name="search_id" value={searchId} />
              <p style={{ margin: "0 0 8px" }}>Close this search and freeze its reports? You can reopen it later if you need to fix something.</p>
              <button className="btn small" type="submit" disabled={closing}>
                Close search and freeze reports
              </button>
              <button type="button" className="btn ghost small" style={{ marginLeft: 6 }} onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" className="btn small" onClick={() => setConfirm("close")}>
              Close search
            </button>
          )}
        </>
      )}

      {isAdmin && (
        <div className="close-round">
          {confirm === "delete" ? (
            <form action={deleteAction}>
              <input type="hidden" name="search_id" value={searchId} />
              <p style={{ margin: "0 0 8px" }}>
                <b>Permanently delete this search now?</b> All responses, links and reports are removed and can&apos;t be recovered.
                The activity log keeps a one-line record that it existed. Type <b>delete</b> to confirm.
              </p>
              <div className="copy-row" style={{ maxWidth: 420 }}>
                <input type="text" name="confirm" aria-label='Type "delete" to confirm' autoComplete="off" />
                <button className="btn danger small" type="submit" disabled={deleting}>
                  Delete permanently
                </button>
              </div>
              <button type="button" className="linklike" style={{ marginTop: 6 }} onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" className="linklike danger" onClick={() => setConfirm("delete")}>
              Delete this search now (admin)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
