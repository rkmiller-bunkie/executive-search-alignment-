"use client";

import { useActionState, useState } from "react";
import { participantAction, closeBoardRound, type ParticipantActionState, type RoundState } from "./actions";
import type { DisplayStatus } from "@/lib/searches";

export type BoardRow = {
  id: string;
  name: string;
  email: string | null;
  status: DisplayStatus | "no_response";
  sent: string;
  expires: string;
  submitted: string;
};

const STATUS: Record<BoardRow["status"], { label: string; cls: string }> = {
  not_sent: { label: "Link not sent", cls: "" },
  sent: { label: "Link sent", cls: "admin" },
  expiring: { label: "Expiring soon", cls: "warn" },
  expired: { label: "Link expired", cls: "off" },
  submitted: { label: "Submitted", cls: "ok" },
  no_response: { label: "Did not respond", cls: "off" },
};

export function BoardPanel({
  searchId,
  rows,
  roundClosed,
  roundClosedOn,
  searchClosed,
}: {
  searchId: string;
  rows: BoardRow[];
  roundClosed: boolean;
  roundClosedOn: string;
  searchClosed: boolean;
}) {
  const [state, action, pending] = useActionState<ParticipantActionState, FormData>(participantAction, {});
  const [round, closeAction, closing] = useActionState<RoundState, FormData>(closeBoardRound, {});
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const submitted = rows.filter((r) => r.status === "submitted").length;
  const editable = !roundClosed && !searchClosed;

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section className="card" id="board">
      <div className="head-row" style={{ marginBottom: 10 }}>
        <div>
          <h2>Board assessment</h2>
          <p className="lede" style={{ margin: 0 }}>
            {rows.length === 0
              ? "Add each trustee, then create their private link."
              : `${submitted} of ${rows.length} trustees have submitted.`}
          </p>
        </div>
        {roundClosed ? (
          <span className="pill ok">Board round closed {roundClosedOn}</span>
        ) : (
          rows.length > 0 && <span className="pill">Results stay locked until every trustee submits or the round is closed</span>
        )}
      </div>

      {state.error && <p className="notice warn" role="alert">{state.error}</p>}
      {state.ok && <p className="notice ok" role="status">{state.ok}</p>}
      {round.error && <p className="notice warn" role="alert">{round.error}</p>}
      {round.ok && <p className="notice ok" role="status">{round.ok}</p>}

      {state.message && (
        <div className="message-box" role="status">
          <p style={{ margin: "0 0 8px" }}>
            <b>Message for {state.message.forName}.</b> Copy it into a new email from your county account. The link is
            shown only now; if it&apos;s lost, create a new one (the old link then stops working).
          </p>
          <div className="field" style={{ marginBottom: 8 }}>
            <label htmlFor="msg-subject">Subject</label>
            <div className="copy-row">
              <input id="msg-subject" type="text" readOnly value={state.message.subject} />
              <button type="button" className="btn ghost small" onClick={() => copy("subject", state.message!.subject)}>
                {copied === "subject" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
          <div className="field" style={{ marginBottom: 8 }}>
            <label htmlFor="msg-body">Message</label>
            <textarea id="msg-body" readOnly value={state.message.body} rows={12} />
          </div>
          <div className="row-actions">
            <button type="button" className="btn small" onClick={() => copy("body", state.message!.body)}>
              {copied === "body" ? "Copied" : "Copy message"}
            </button>
            <button type="button" className="btn ghost small" onClick={() => copy("link", state.message!.link)}>
              {copied === "link" ? "Copied" : "Copy link only"}
            </button>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Trustee</th>
                <th>Status</th>
                <th>Link sent</th>
                <th>Expires</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const s = STATUS[r.status];
                return (
                  <tr key={r.id}>
                    <td data-l="Trustee">
                      <b>{r.name}</b>
                      {r.email && <div style={{ fontSize: 14, color: "var(--mute)", overflowWrap: "anywhere" }}>{r.email}</div>}
                    </td>
                    <td data-l="Status">
                      <span className={`pill ${s.cls}`}>{s.label}</span>
                      {r.status === "submitted" && <div style={{ fontSize: 13, color: "var(--mute)" }}>{r.submitted}</div>}
                    </td>
                    <td data-l="Link sent">{r.sent}</td>
                    <td data-l="Expires">{r.status === "submitted" || r.status === "no_response" ? "—" : r.expires}</td>
                    <td data-l="Actions">
                      {editable && r.status !== "submitted" && (
                        <div className="row-actions">
                          <form action={action}>
                            <input type="hidden" name="search_id" value={searchId} />
                            <input type="hidden" name="participant_id" value={r.id} />
                            <input type="hidden" name="intent" value={r.status === "not_sent" ? "invite" : "remind"} />
                            <button className="btn small" type="submit" disabled={pending}>
                              {r.status === "not_sent" ? "Create link and invitation" : "New link and reminder"}
                            </button>
                          </form>
                          {confirmRemove === r.id ? (
                            <form action={action} onSubmit={() => setConfirmRemove(null)}>
                              <input type="hidden" name="search_id" value={searchId} />
                              <input type="hidden" name="participant_id" value={r.id} />
                              <input type="hidden" name="intent" value="remove" />
                              <button className="btn danger small" type="submit" disabled={pending}>
                                Confirm remove
                              </button>
                              <button type="button" className="btn ghost small" style={{ marginLeft: 6 }} onClick={() => setConfirmRemove(null)}>
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <button type="button" className="btn ghost small" onClick={() => setConfirmRemove(r.id)}>
                              Remove
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editable && (
        <form action={action} className="add-row">
          <input type="hidden" name="search_id" value={searchId} />
          <input type="hidden" name="intent" value="add" />
          <div className="field">
            <label htmlFor="trustee-name">Trustee name</label>
            <input id="trustee-name" name="name" type="text" autoComplete="off" required />
          </div>
          <div className="field">
            <label htmlFor="trustee-email">Email (optional, for your reference)</label>
            <input id="trustee-email" name="email" type="email" autoComplete="off" />
          </div>
          <button className="btn ghost" type="submit" disabled={pending}>
            Add trustee
          </button>
        </form>
      )}

      {editable && submitted > 0 && submitted < rows.length && (
        <div className="close-round">
          {confirmClose ? (
            <form action={closeAction} onSubmit={() => setConfirmClose(false)}>
              <input type="hidden" name="search_id" value={searchId} />
              <p style={{ margin: "0 0 8px" }}>
                Close the board round with {submitted} of {rows.length} trustees? Remaining links stop working, and the
                report will note how many trustees responded.
              </p>
              <button className="btn danger small" type="submit" disabled={closing}>
                Close board round
              </button>
              <button type="button" className="btn ghost small" style={{ marginLeft: 6 }} onClick={() => setConfirmClose(false)}>
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" className="btn ghost small" onClick={() => setConfirmClose(true)}>
              Close board round without remaining trustees
            </button>
          )}
        </div>
      )}
    </section>
  );
}
