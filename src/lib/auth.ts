import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "facilitator";

export type StaffProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  active: boolean;
  must_change_password: boolean;
};

/** The signed-in staff member and their profile, or null. */
export async function getStaff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, active, must_change_password")
    .eq("id", user.id)
    .single<StaffProfile>();

  if (!profile) return null;
  return { user, profile, supabase };
}

/**
 * Use at the top of every staff page and server action.
 * Sends people to sign in, blocks deactivated accounts, and forces a
 * password change after an admin sets a temporary password.
 */
export async function requireStaff(opts: { allowPasswordChange?: boolean } = {}) {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  if (!staff.profile.active) {
    await staff.supabase.auth.signOut();
    redirect("/login?error=inactive");
  }
  if (staff.profile.must_change_password && !opts.allowPasswordChange) {
    redirect("/change-password");
  }
  return staff;
}

export async function requireAdmin() {
  const staff = await requireStaff();
  if (staff.profile.role !== "admin") redirect("/dashboard");
  return staff;
}
