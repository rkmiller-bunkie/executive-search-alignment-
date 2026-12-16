"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";
import { PasswordInput } from "@/components/PasswordInput";

export function SignInForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});

  return (
    <form action={action} noValidate>
      {notice && !state.error && <p className="notice warn" role="alert">{notice}</p>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          autoComplete="username"
          defaultValue={state.email}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" />
      </div>
      {state.error && (
        <p className="error" role="alert" style={{ marginTop: 0, marginBottom: 14 }}>
          {state.error}
        </p>
      )}
      <button className="btn block" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
