"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/activity";

export type SettingsState = { ok?: string; error?: string };

const RULES = {
  retention_months: { min: 1, max: 60, label: "Retention period" },
  link_days: { min: 3, max: 60, label: "Link lifetime" },
  reminder_days_before_expiry: { min: 1, max: 14, label: "Expiring-soon warning" },
} as const;

export async function saveSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const { user } = await requireAdmin();
  const values: Record<string, number> = {};
  for (const [key, rule] of Object.entries(RULES)) {
    const v = Number(formData.get(key));
    if (!Number.isInteger(v) || v < rule.min || v > rule.max) {
      return { error: `${rule.label} must be a whole number from ${rule.min} to ${rule.max}.` };
    }
    values[key] = v;
  }
  if (values.reminder_days_before_expiry >= values.link_days) {
    return { error: "The expiring-soon warning must be shorter than the link lifetime." };
  }

  // Settings can only be written by the server, after the admin check above.
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from("settings")
    .upsert(Object.entries(values).map(([key, value]) => ({ key, value, updated_at: now })));
  if (error) return { error: `Settings could not be saved: ${error.message}` };

  await logActivity(user.id, "settings_updated", values);
  revalidatePath("/admin/settings");
  return { ok: "Settings saved. The retention period applies to searches closed from now on." };
}
