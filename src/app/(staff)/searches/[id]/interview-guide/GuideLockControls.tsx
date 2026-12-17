"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { unlockGuideAction } from "./actions";

export function GuideLockControls({ searchId, canUnlock }: { searchId: string; canUnlock: boolean }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="no-print report-tools">
      <a href={`/searches/${searchId}`}>← Back to search</a>
      <div className="row-actions">
        {canUnlock &&
          (confirm ? (
            <>
              <span style={{ fontSize: 14 }}>Unlock? If interviews have started, keep the questions the same for everyone.</span>
              <button
                type="button"
                className="btn danger small"
                disabled={busy}
                onClick={() =>
                  start(async () => {
                    const r = await unlockGuideAction(searchId);
                    setMsg(r.error ?? null);
                    setConfirm(false);
                    router.refresh();
                  })
                }
              >
                Unlock to edit
              </button>
              <button type="button" className="btn ghost small" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="btn ghost small" onClick={() => setConfirm(true)}>
              Unlock
            </button>
          ))}
        <button type="button" className="btn small" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>
      {msg && <p className="notice warn">{msg}</p>}
    </div>
  );
}
