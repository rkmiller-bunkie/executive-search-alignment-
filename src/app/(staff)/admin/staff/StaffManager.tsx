"use client";

import { useActionState, useState } from "react";
import { staffAction, type StaffActionState } from "./actions";

export type StaffRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "facilitator";
  active: boolean;
  must_change_password: boolean;
  created: string;
};

export function StaffManager({ rows, meId }: { rows: StaffRow[]; meId: string }) {
  const [state, action, pending] = useActionState<StaffActionState, FormData>(staffAction, {});
  const [confirming, setConfirming] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      {state.error && <p className="notice warn" role="alert">{state.error}</p>}
      {state.ok && (
        <div className="notice ok" role="status">
          <b>{state.ok}</b>
          {state.tempPassword && (
            <div style={{ color: "var(--ink)", marginTop: 6 }}>
              Give this temporary password to {state.forEmail} directly (in person, by phone, or by a separate
              message). They will choose their own password the first time they sign in. It won&apos;t be shown again.
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span className="temp-pw">{state.tempPassword}</span>
                <button type="button" className="btn ghost small" onClick={() => copy(state.tempPassword!)}>
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <section className="card">
        <h2>Add a staff member</h2>
        <p className="lede" style={{ marginBottom: 14 }}>
          The site creates a temporary password for you to pass along. Facilitators can run every search; admins can
          also manage staff.
        </p>
        <form action={action}>
          <input type="hidden" name="intent" value="create" />
          <div className="grid2">
            <div className="field">
              <label htmlFor="full_name">Name</label>
              <input type="text" id="full_name" name="full_name" autoComplete="off" required />
            </div>
            <div className="field">
              <label htmlFor="new_email">Email</label>
              <input type="email" id="new_email" name="email" autoComplete="off" required />
            </div>
          </div>
          <div className="field" style={{ maxWidth: 280 }}>
            <label htmlFor="role">Role</label>
            <select id="role" name="role" defaultValue="facilitator">
              <option value="facilitator">Facilitator</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Working…" : "Create account"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Staff accounts</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const isMe = r.id === meId;
                return (
                  <tr key={r.id}>
                    <td data-l="Name">
                      {r.full_name || "—"}
                      {isMe && " (you)"}
                    </td>
                    <td data-l="Email" style={{ overflowWrap: "anywhere" }}>{r.email}</td>
                    <td data-l="Role">
                      <span className={`pill ${r.role === "admin" ? "admin" : ""}`}>
                        {r.role === "admin" ? "Admin" : "Facilitator"}
                      </span>
                    </td>
                    <td data-l="Status">
                      {!r.active ? (
                        <span className="pill off">Deactivated</span>
                      ) : r.must_change_password ? (
                        <span className="pill">Temporary password</span>
                      ) : (
                        <span className="pill ok">Active</span>
                      )}
                    </td>
                    <td data-l="Added">{r.created}</td>
                    <td data-l="Actions">
                      {isMe ? (
                        <span style={{ color: "var(--mute)", fontSize: 14 }}>Use Change password</span>
                      ) : (
                        <div className="row-actions">
                          {r.active && (
                            <form action={action}>
                              <input type="hidden" name="intent" value="reset" />
                              <input type="hidden" name="id" value={r.id} />
                              <button className="btn ghost small" type="submit" disabled={pending}>
                                Reset password
                              </button>
                            </form>
                          )}
                          {r.active && confirming !== r.id && (
                            <button className="btn danger small" type="button" onClick={() => setConfirming(r.id)}>
                              Deactivate
                            </button>
                          )}
                          {r.active && confirming === r.id && (
                            <form action={action} onSubmit={() => setConfirming(null)}>
                              <input type="hidden" name="intent" value="deactivate" />
                              <input type="hidden" name="id" value={r.id} />
                              <button className="btn danger small" type="submit" disabled={pending}>
                                Confirm deactivate
                              </button>
                              <button className="btn ghost small" type="button" onClick={() => setConfirming(null)} style={{ marginLeft: 6 }}>
                                Cancel
                              </button>
                            </form>
                          )}
                          {!r.active && (
                            <form action={action}>
                              <input type="hidden" name="intent" value="reactivate" />
                              <input type="hidden" name="id" value={r.id} />
                              <button className="btn ghost small" type="submit" disabled={pending}>
                                Reactivate
                              </button>
                            </form>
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
      </section>
    </>
  );
}
