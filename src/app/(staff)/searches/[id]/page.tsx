import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { POSITION_LABELS, STATUS_LABELS, formatDate } from "@/lib/labels";
import { displayStatus, loadSearch, readSetting, setupLocked, staffDirectory } from "@/lib/searches";
import { BoardPanel, type BoardRow } from "./BoardPanel";

export const metadata: Metadata = { title: "Search | Leadership Alignment" };

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const { supabase } = await requireStaff();
  const loaded = await loadSearch(supabase, id);
  if (!loaded) notFound();
  const { search, participants } = loaded;

  const reminderDays = Number(await readSetting(supabase, "reminder_days_before_expiry", 3)) || 3;
  const staff = await staffDirectory();
  const facilitator = staff.find((s) => s.id === search.facilitator_id)?.name ?? "—";
  const setup = search.question_setup;
  const locked = setupLocked(participants);
  const roundClosed = Boolean(search.board_round_closed_at);

  const boardRows: BoardRow[] = participants
    .filter((p) => p.kind === "board")
    .map((p) => {
      let status: BoardRow["status"] = displayStatus(p, reminderDays);
      if (roundClosed && status !== "submitted") status = "no_response";
      return {
        id: p.id,
        name: p.name,
        email: p.email,
        status,
        sent: formatDate(p.sent_at),
        expires: formatDate(p.link_expires_at),
        submitted: p.submitted_at ? `on ${formatDate(p.submitted_at)}` : "",
      };
    });

  return (
    <>
      <p style={{ margin: "0 0 8px" }}>
        <Link href="/dashboard">← Searches</Link>
      </p>
      <div className="head-row">
        <div>
          <h1>{search.district_name}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {search.position_title || POSITION_LABELS[search.position_type]} search · Facilitator: {facilitator}
            {search.target_date && <> · Target {formatDate(search.target_date)}</>}
          </p>
        </div>
        <span className="pill admin" style={{ fontSize: 15, padding: "4px 14px" }}>
          {STATUS_LABELS[search.status]}
        </span>
      </div>

      {saved && <p className="notice ok">Questions saved.</p>}
      <section className="card">
        <div className="head-row" style={{ marginBottom: 6 }}>
          <h2>Questions</h2>
          {locked ? (
            <span className="pill">Locked: links have been sent</span>
          ) : (
            <Link className="btn ghost small" href={`/searches/${search.id}/setup`}>
              Edit questions
            </Link>
          )}
        </div>
        <p style={{ margin: 0 }}>
          {setup.pairs.length} tradeoffs · {setup.areas.length ? `${setup.areas.length} priority areas` : "no priority areas"} ·{" "}
          {setup.slider ? `time slider (${setup.slider.left} to ${setup.slider.right})` : "no time slider"} ·{" "}
          {setup.reflections.length} reflection prompts
        </p>
        {!locked && (
          <p className="lede" style={{ margin: "6px 0 0", fontSize: 15 }}>
            Questions lock when the first private link is created, so every response is compared on the same items.
          </p>
        )}
      </section>

      <BoardPanel
        searchId={search.id}
        rows={boardRows}
        roundClosed={roundClosed}
        roundClosedOn={formatDate(search.board_round_closed_at)}
        searchClosed={search.status === "closed"}
      />

      <section className="card" style={{ opacity: 0.75 }}>
        <h2>Candidates and alignment reports</h2>
        <p className="lede" style={{ margin: 0 }}>
          Candidate links, the board alignment check and candidate alignment reports arrive in the next build stage.
          {roundClosed ? " The board round is complete, so this search is ready for them." : ""}
        </p>
      </section>
    </>
  );
}
