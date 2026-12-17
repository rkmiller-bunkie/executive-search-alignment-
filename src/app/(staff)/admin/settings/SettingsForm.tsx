"use client";

import { useActionState } from "react";
import { saveSettings, type SettingsState } from "./actions";

export function SettingsForm({ retention, linkDays, reminderDays }: { retention: number; linkDays: number; reminderDays: number }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettings, {});
  return (
    <form action={action} className="card" style={{ maxWidth: 640 }}>
      <h2>Settings</h2>
      {state.error && <p className="notice warn" role="alert">{state.error}</p>}
      {state.ok && <p className="notice ok" role="status">{state.ok}</p>}
      <div className="field">
        <label htmlFor="retention_months">Keep closed searches for (months)</label>
        <input type="number" id="retention_months" name="retention_months" min={1} max={60} defaultValue={retention} style={{ maxWidth: 140 }} />
        <p className="hint">Responses and reports are deleted automatically this many months after a search closes. Confirm with county counsel.</p>
      </div>
      <div className="field">
        <label htmlFor="link_days">Private links last (days)</label>
        <input type="number" id="link_days" name="link_days" min={3} max={60} defaultValue={linkDays} style={{ maxWidth: 140 }} />
      </div>
      <div className="field">
        <label htmlFor="reminder_days_before_expiry">Flag links as expiring soon (days before)</label>
        <input
          type="number"
          id="reminder_days_before_expiry"
          name="reminder_days_before_expiry"
          min={1}
          max={14}
          defaultValue={reminderDays}
          style={{ maxWidth: 140 }}
        />
      </div>
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
