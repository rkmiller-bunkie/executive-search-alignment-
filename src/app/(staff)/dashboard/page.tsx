import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { POSITION_LABELS, STATUS_LABELS, formatDate } from "@/lib/labels";
import { DeleteSearchButton } from "./DeleteSearchButton";

export const metadata: Metadata = { title: "Searches | Leadership Alignment" };

type SearchRow = {
  id: string;
  district_name: string;
  position_type: keyof typeof POSITION_LABELS;
  status: keyof typeof STATUS_LABELS;
  target_date: string | null;
  created_at: string;
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string; deleted?: string }>;
}) {
  const { supabase, profile } = await requireStaff();
  const isAdmin = profile.role === "admin";
  const { password, deleted } = await searchParams;
  const { data: searches, error } = await supabase
    .from("searches")
    .select("id, district_name, position_type, status, target_date, created_at")
    .order("created_at", { ascending: false })
    .returns<SearchRow[]>();

  const open = (searches ?? []).filter((s) => s.status !== "closed");
  const closed = (searches ?? []).filter((s) => s.status === "closed");

  return (
    <>
      <div className="head-row">
        <div>
          <h1>Searches</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            Every search the county is running or has run in the last year.
          </p>
        </div>
        <Link className="btn" href="/searches/new">
          New search
        </Link>
      </div>

      {password === "changed" && <p className="notice ok">Your password was saved.</p>}
      {deleted && <p className="notice ok">The search and all of its responses and reports were deleted.</p>}
      {error && <p className="notice warn">Searches could not be loaded: {error.message}</p>}

      {!error && open.length === 0 && closed.length === 0 && (
        <div className="empty">
          <b>No searches yet</b>
          Click New search to start one for a district.
        </div>
      )}

      {open.length > 0 && <SearchTable title="Open searches" rows={open} isAdmin={isAdmin} />}
      {closed.length > 0 && <SearchTable title="Closed searches" rows={closed} isAdmin={isAdmin} />}
    </>
  );
}

function SearchTable({ title, rows, isAdmin }: { title: string; rows: SearchRow[]; isAdmin: boolean }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="scroll">
        <table className="stack">
          <thead>
            <tr>
              <th>District</th>
              <th>Position</th>
              <th>Stage</th>
              <th>Target date</th>
              <th>Created</th>
              {isAdmin && <th><span className="sr">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td data-l="District">
                  <Link href={`/searches/${s.id}`}>
                    <b>{s.district_name}</b>
                  </Link>
                </td>
                <td data-l="Position">{POSITION_LABELS[s.position_type]}</td>
                <td data-l="Stage">
                  <span className="pill">{STATUS_LABELS[s.status]}</span>
                </td>
                <td data-l="Target date">{formatDate(s.target_date)}</td>
                <td data-l="Created">{formatDate(s.created_at)}</td>
                {isAdmin && (
                  <td data-l="" className="row-delete">
                    <DeleteSearchButton searchId={s.id} district={s.district_name} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
