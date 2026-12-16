"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";
import { generateTemporaryPassword } from "@/lib/password";

export type StaffActionState = {
  ok?: string;
  error?: string;
  tempPassword?: string;
  forEmail?: string;
};

// Long enough to mean "until reactivated".
const BAN_FOREVER = "876000h";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function staffAction(_prev: StaffActionState, formData: FormData): Promise<StaffActionState> {
  const { user: me } = await requireAdmin();
  const admin = createAdminClient();
  const intent = String(formData.get("intent") ?? "");

  if (intent === "create") {
    const fullName = String(formData.get("full_name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const role = formData.get("role") === "admin" ? "admin" : "facilitator";
    if (!fullName) return { error: "Enter the staff member's name." };
    if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

    const tempPassword = generateTemporaryPassword();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      app_metadata: { role, full_name: fullName, must_change_password: true },
    });
    if (error || !data.user) {
      const exists = error?.message?.toLowerCase().includes("already");
      return { error: exists ? "A staff account with that email already exists." : `Could not create the account: ${error?.message}` };
    }
    await logActivity(me.id, "staff_created", { staff_id: data.user.id, email, role });
    revalidatePath("/admin/staff");
    return { ok: `Account created for ${fullName}.`, tempPassword, forEmail: email };
  }

  const targetId = String(formData.get("id") ?? "");
  if (!targetId) return { error: "No staff member was selected." };
  if (targetId === me.id) {
    return { error: "You can't change your own account here. Use Change password instead." };
  }

  const { data: target } = await admin
    .from("profiles")
    .select("id, email, full_name")
    .eq("id", targetId)
    .single();
  if (!target) return { error: "That staff member could not be found." };
  const label = target.full_name || target.email;

  if (intent === "reset") {
    const tempPassword = generateTemporaryPassword();
    const { error } = await admin.auth.admin.updateUserById(targetId, { password: tempPassword });
    if (error) return { error: `Could not reset the password: ${error.message}` };
    await admin.from("profiles").update({ must_change_password: true }).eq("id", targetId);
    await logActivity(me.id, "staff_password_reset", { staff_id: targetId, email: target.email });
    revalidatePath("/admin/staff");
    return { ok: `New temporary password for ${label}.`, tempPassword, forEmail: target.email };
  }

  if (intent === "deactivate") {
    const { error } = await admin.auth.admin.updateUserById(targetId, { ban_duration: BAN_FOREVER });
    if (error) return { error: `Could not deactivate the account: ${error.message}` };
    await admin
      .from("profiles")
      .update({ active: false, deactivated_at: new Date().toISOString() })
      .eq("id", targetId);
    await logActivity(me.id, "staff_deactivated", { staff_id: targetId, email: target.email });
    revalidatePath("/admin/staff");
    return { ok: `${label} has been deactivated and can no longer sign in.` };
  }

  if (intent === "reactivate") {
    const { error } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "none" });
    if (error) return { error: `Could not reactivate the account: ${error.message}` };
    await admin.from("profiles").update({ active: true, deactivated_at: null }).eq("id", targetId);
    await logActivity(me.id, "staff_reactivated", { staff_id: targetId, email: target.email });
    revalidatePath("/admin/staff");
    return { ok: `${label} can sign in again with their existing password.` };
  }

  return { error: "Unknown action." };
}
