import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type ActivityAction =
  | "sign_in"
  | "password_changed"
  | "staff_created"
  | "staff_password_reset"
  | "staff_deactivated"
  | "staff_reactivated";

/**
 * Append an entry to the activity log. Written with the service role so the
 * log cannot be edited or deleted by staff accounts.
 */
export async function logActivity(
  actorId: string | null,
  action: ActivityAction,
  detail: Record<string, unknown> = {},
  searchId: string | null = null,
) {
  const admin = createAdminClient();
  const { error } = await admin.from("activity_log").insert({
    actor_id: actorId,
    action,
    search_id: searchId,
    detail,
  });
  if (error) console.error("Failed to write activity log", error.message);
}
