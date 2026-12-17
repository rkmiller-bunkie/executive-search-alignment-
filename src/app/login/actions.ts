"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

export type SignInState = { error?: string; email?: string };

// Supabase error codes mapped to plain-language messages.
// https://supabase.com/docs/guides/auth/debugging/error-codes
function describeAuthError(code: string | undefined, message: string): string {
  switch (code) {
    case "invalid_credentials":
      return "That email and password don't match. Check for typos, or ask your administrator to reset your password.";
    case "email_not_confirmed":
      return "This account hasn't been confirmed yet. Ask your administrator to confirm it in Supabase.";
    case "user_banned":
      return "This account has been deactivated. Contact your administrator if you need access.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many sign-in attempts. Wait a few minutes and try again.";
    default:
      // Unexpected: usually a setup problem (wrong project URL or key).
      return `Sign-in failed: ${message}${code ? ` (code: ${code})` : ""}. If this keeps happening, check the site's Supabase settings.`;
  }
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password.", email };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (e) {
    console.error("[sign-in] Supabase client could not be created", e);
    return { error: `The site isn't connected to Supabase: ${(e as Error).message}`, email };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    console.error("[sign-in] auth failed", { code: error?.code, status: error?.status, message: error?.message });
    return { error: describeAuthError(error?.code, error?.message ?? "no user returned"), email };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[sign-in] profile lookup failed", profileError);
    await supabase.auth.signOut();
    return {
      error: `Your login worked, but your staff profile couldn't be read: ${profileError.message}. Check that the database setup file was run.`,
      email,
    };
  }

  if (!profile) {
    await supabase.auth.signOut();
    return {
      error: "Your login worked, but there's no staff profile for it. Ask your administrator to create your account from the Staff page.",
      email,
    };
  }

  if (!profile.active) {
    await supabase.auth.signOut();
    return { error: "This account has been deactivated. Contact your administrator if you need access.", email };
  }

  await logActivity(data.user.id, "sign_in");
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
