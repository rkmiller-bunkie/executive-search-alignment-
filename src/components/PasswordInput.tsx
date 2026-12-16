"use client";

import { useState } from "react";

type Props = {
  id: string;
  name: string;
  autoComplete: string;
  minLength?: number;
};

export function PasswordInput({ id, name, autoComplete, minLength }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="pw">
      <input
        type={visible ? "text" : "password"}
        id={id}
        name={name}
        autoComplete={autoComplete}
        minLength={minLength}
        required
      />
      <button
        type="button"
        className="show"
        aria-controls={id}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
