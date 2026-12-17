import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/labels";
import { readSetting } from "@/lib/searches";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Settings | Leadership Alignment" };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const [retention, linkDays, reminderDays] = await Promise.all([
    readSetting(supabase, "retention_months", 12),
    readSetting(supabase, "link_days", 14),
    readSetting(supabase, "reminder_days_before_expiry", 3),
  ]);

  const { data: upcoming } = await supabase
    .from("searches")
    .select("id, district_name, closed_at, delete_after")
    .eq("status", "closed")
    .not("delete_after", "is", null)
    .order("delete_after", { ascending: true });

  return (
    <>
      <h1>Settings</h1>
      <p className="lede">Site-wide settings and the deletion schedule for closed searches.</p>
      <SettingsForm retention={Number(retention)} linkDays={Number(linkDays)} reminderDays={Number(reminderDays)} />

      <section className="card">
        <h2>Scheduled deletions</h2>
        <p className="lede" style={{ marginTop: 0 }}>
          Closed searches and the date their responses and reports will be deleted automatically. To delete one sooner, open it
          and use &ldquo;Delete this search now&rdquo;.
        </p>
        {!upcoming?.length ? (
          <div className="empty">
            <b>No closed searches</b>
          </div>
        ) : (
          <div className="scroll">
            <table className="stack">
              <thead>
                <tr>
                  <th>District</th>
                  <th>Closed</th>
                  <th>Deleted on or after</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((s) => (
                  <tr key={s.id}>
                    <td data-l="District">
                      <Link href={`/searches/${s.id}`}>{s.district_name}</Link>
                    </td>
                    <td data-l="Closed">{formatDate(s.closed_at)}</td>
                    <td data-l="Deleted on or after">{formatDate(s.delete_after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
