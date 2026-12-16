"use client";

import { useActionState } from "react";
import { changePassword, type ChangePasswordState } from "./actions";
import { PasswordInput } from "@/components/PasswordInput";

export function ChangePasswordForm({ minLength }: { minLength: number }) {
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changePassword, {});
  return (
    <form action={action} noValidate style={{ maxWidth: 420 }}>
      <div className="field">
        <label htmlFor="password">New password</label>
        <PasswordInput id="password" name="password" autoComplete="new-password" minLength={minLength} />
        <p className="hint">At least {minLength} characters. A short phrase is easier to remember than a code.</p>
      </div>
      <div className="field">
        <label htmlFor="confirm">Type it again</label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" minLength={minLength} />
      </div>
      {state.error && (
        <p className="error" role="alert" style={{ marginTop: 0, marginBottom: 14 }}>
          {state.error}
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
