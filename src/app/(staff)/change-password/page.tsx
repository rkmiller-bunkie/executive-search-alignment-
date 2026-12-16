import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

export const metadata: Metadata = { title: "Change password | Leadership Alignment" };

export default async function ChangePasswordPage() {
  const { profile } = await requireStaff({ allowPasswordChange: true });
  const forced = profile.must_change_password;

  return (
    <section className="card" style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize: 28 }}>{forced ? "Choose your password" : "Change password"}</h1>
      <p className="lede">
        {forced
          ? "You signed in with a temporary password. Choose your own password to continue."
          : "Choose a new password for your account."}
      </p>
      <ChangePasswordForm minLength={MIN_PASSWORD_LENGTH} />
    </section>
  );
}
