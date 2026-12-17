import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { POSITION_LABELS, STATUS_LABELS, formatDate } from "@/lib/labels";
import { displayStatus, loadSearch, readSetting, setupLocked, staffDirectory, type Participant } from "@/lib/searches";
import { ParticipantPanel, type ParticipantRow } from "./ParticipantPanel";
import { LifecycleControls } from "./LifecycleControls";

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
  const { supabase, profile } = await requireStaff();
  const loaded = await loadSearch(supabase, id);
  if (!loaded) notFound();
  const { search, participants } = loaded;

  const reminderDays = Number(await readSetting(supabase, "reminder_days_before_expiry", 3)) || 3;
  const staff = await staffDirectory();
  const facilitator = staff.find((s) => s.id === search.facilitator_id)?.name ?? "—";
  const setup = search.question_setup;
  const locked = setupLocked(participants);
  const roundClosed = Boolean(search.board_round_closed_at);
  const closed = search.status === "closed";

  const toRow = (p: Participant, noResponse: boolean): ParticipantRow => {
    let status: ParticipantRow["status"] = displayStatus(p, reminderDays);
    if (noResponse && status !== "submitted") status = "no_response";
    return {
      id: p.id,
      name: p.name,
      email: p.email,
      status,
      sent: formatDate(p.sent_at),
      expires: formatDate(p.link_expires_at),
      submitted: p.submitted_at ? `on ${formatDate(p.submitted_at)}` : "",
    };
  };
  const boardRows = participants.filter((p) => p.kind === "board").map((p) => toRow(p, roundClosed));
  const candidateRows = participants.filter((p) => p.kind === "candidate").map((p) => toRow(p, closed));
  const boardSubmitted = boardRows.filter((r) => r.status === "submitted").length;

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
          {locked || closed ? (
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

      <ParticipantPanel
        kind="board"
        searchId={search.id}
        rows={boardRows}
        roundClosed={roundClosed}
        roundClosedOn={formatDate(search.board_round_closed_at)}
        editable={!roundClosed && !closed}
      />

      <section className="card">
        <div className="head-row" style={{ marginBottom: 6 }}>
          <h2>Board alignment check</h2>
          {roundClosed && boardSubmitted > 0 && (
            <Link className="btn small" href={`/searches/${search.id}/board-report`}>
              Open board alignment check
            </Link>
          )}
        </div>
        <p className="lede" style={{ margin: 0 }}>
          {roundClosed
            ? "Review where trustees agree and disagree, and settle major disagreements with the board before candidate interviews."
            : "Unlocks when every trustee has submitted or the board round is closed."}
        </p>
      </section>

      <ParticipantPanel
        kind="candidate"
        searchId={search.id}
        rows={candidateRows}
        roundClosed={false}
        roundClosedOn=""
        editable={roundClosed && !closed}
        lockedNote={closed ? "The search is closed." : "Candidates can be added once the board round is closed and you've reviewed the board alignment check."}
        reportLinks
      />

      <section className="card">
        <div className="head-row" style={{ marginBottom: 6 }}>
          <h2>Interview guide</h2>
          {roundClosed && (search.interview_guide || candidateRows.some((r) => r.status === "submitted")) && (
            <Link className="btn small" href={`/searches/${search.id}/interview-guide`}>
              {search.guide_finalized_at ? "Open interview guide" : search.interview_guide ? "Edit interview guide" : "Create interview guide"}
            </Link>
          )}
        </div>
        <p className="lede" style={{ margin: 0 }}>
          {search.guide_finalized_at
            ? `Finalized ${formatDate(search.guide_finalized_at)}. Every candidate is asked these questions.`
            : search.interview_guide
              ? "Draft. Finalize it before interviews so every candidate is asked the same questions."
              : "One shared set of questions for every candidate, generated from all candidates' results once they submit."}
        </p>
      </section>

      <LifecycleControls
        searchId={search.id}
        status={search.status}
        canClose={roundClosed}
        isAdmin={profile.role === "admin"}
        deleteAfter={formatDate(search.delete_after)}
        pendingCandidates={candidateRows.filter((r) => r.status !== "submitted").length}
      />
    </>
  );
}
