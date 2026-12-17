"use client";

import { useActionState } from "react";
import { createSearch, type NewSearchState } from "./actions";

export function NewSearchForm({ staff, meId }: { staff: { id: string; name: string }[]; meId: string }) {
  const [state, action, pending] = useActionState<NewSearchState, FormData>(createSearch, {});
  return (
    <form action={action} className="card" style={{ maxWidth: 720 }}>
      <div className="field">
        <label htmlFor="district_name">District</label>
        <input type="text" id="district_name" name="district_name" placeholder="e.g. Sample Valley Union School District" required />
        <p className="hint">Each board request is its own search. Nothing is reused from earlier searches.</p>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="position_type">Position type</label>
          <select id="position_type" name="position_type" defaultValue="superintendent_principal">
            <option value="superintendent_principal">Superintendent/Principal</option>
            <option value="superintendent">Superintendent</option>
            <option value="principal">Site principal</option>
            <option value="other">Other district leader</option>
          </select>
          <p className="hint">Sets the starting questions. You can adjust them next.</p>
        </div>
        <div className="field">
          <label htmlFor="position_title">Position title in messages (optional)</label>
          <input type="text" id="position_title" name="position_title" placeholder="e.g. Superintendent/Principal" />
        </div>
      </div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="facilitator_id">Facilitator</label>
          <select id="facilitator_id" name="facilitator_id" defaultValue={meId}>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid2">
          <div className="field">
            <label htmlFor="start_date">Start date</label>
            <input type="date" id="start_date" name="start_date" className="date" />
          </div>
          <div className="field">
            <label htmlFor="target_date">Target date</label>
            <input type="date" id="target_date" name="target_date" className="date" />
          </div>
        </div>
      </div>
      {state.error && (
        <p className="error" role="alert" style={{ marginTop: 0, marginBottom: 14 }}>
          {state.error}
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create search and choose questions"}
      </button>
    </form>
  );
}
