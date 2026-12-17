import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type ActivityAction =
  | "sign_in"
  | "password_changed"
  | "staff_created"
  | "staff_password_reset"
  | "staff_deactivated"
  | "staff_reactivated"
  | "search_created"
  | "search_updated"
  | "setup_saved"
  | "participant_added"
  | "participant_removed"
  | "link_created"
  | "reminder_link_created"
  | "board_round_closed"
  | "response_submitted"
  | "search_closed"
  | "search_reopened"
  | "search_deleted"
  | "report_viewed"
  | "settings_updated"
  | "guide_generated"
  | "guide_saved"
  | "guide_finalized"
  | "guide_unlocked";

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
