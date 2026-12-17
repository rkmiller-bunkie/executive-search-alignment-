import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/labels";

export const metadata: Metadata = { title: "Activity | Leadership Alignment" };

const ACTION_LABELS: Record<string, string> = {
  sign_in: "Signed in",
  password_changed: "Changed their password",
  staff_created: "Created a staff account",
  staff_password_reset: "Reset a staff password",
  staff_deactivated: "Deactivated a staff account",
  staff_reactivated: "Reactivated a staff account",
  search_created: "Created a search",
  search_updated: "Updated search details",
  setup_saved: "Saved a question setup",
  participant_added: "Added a participant",
  participant_removed: "Removed a participant",
  link_created: "Created a private link",
  reminder_link_created: "Created a reminder link",
  board_round_closed: "Closed a board round",
  response_submitted: "Assessment submitted",
  search_closed: "Closed a search and froze its reports",
  search_reopened: "Reopened a search",
  search_deleted: "Deleted a search",
  search_deleted_retention: "Search deleted automatically (retention period ended)",
  report_viewed: "Viewed a report",
  settings_updated: "Changed site settings",
  guide_generated: "Generated an interview guide",
  guide_saved: "Edited an interview guide",
  guide_finalized: "Finalized an interview guide",
  guide_unlocked: "Unlocked an interview guide",
};

type Row = {
  id: number;
  action: string;
  detail: Record<string, unknown>;
  created_at: string;
  actor: { email: string; full_name: string | null } | null;
};

export default async function ActivityPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("activity_log")
    .select("id, action, detail, created_at, actor:profiles(email, full_name)")
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<Row[]>();

  return (
    <>
      <h1>Activity</h1>
      <p className="lede">The most recent 200 actions on the site, newest first. Entries can&apos;t be edited or removed.</p>
      {error && <p className="notice warn">Activity could not be loaded: {error.message}</p>}
      {!error && (data ?? []).length === 0 && <div className="empty"><b>No activity yet</b></div>}
      {(data ?? []).length > 0 && (
        <section className="card">
          <div className="scroll">
            <table className="stack">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>What</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data!.map((r) => (
                  <tr key={r.id}>
                    <td data-l="When" style={{ whiteSpace: "nowrap" }}>{formatDateTime(r.created_at)}</td>
                    <td data-l="Who">{r.actor?.full_name || r.actor?.email || "System"}</td>
                    <td data-l="What">{ACTION_LABELS[r.action] ?? r.action}</td>
                    <td data-l="Details" style={{ overflowWrap: "anywhere" }}>
                      {[r.detail?.district, r.detail?.report, r.detail?.name, r.detail?.email].filter((v) => typeof v === "string").join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
