import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/labels";
import { loadSearch, positionLabel } from "@/lib/searches";
import { GuideDocument } from "./GuideDocument";
import { GuideEditor } from "./GuideEditor";
import { GuideLockControls } from "./GuideLockControls";

export const metadata: Metadata = { title: "Interview guide | Leadership Alignment" };

export default async function InterviewGuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireStaff();
  const loaded = await loadSearch(supabase, id);
  if (!loaded) notFound();
  const { search, participants } = loaded;
  if (!search.board_round_closed_at) redirect(`/searches/${id}`);

  const candidates = participants.filter((p) => p.kind === "candidate");
  const submitted = candidates.filter((p) => p.status === "submitted").length;
  const closed = search.status === "closed";
  const locked = Boolean(search.guide_finalized_at) || closed;

  if (locked && search.interview_guide) {
    return (
      <>
        <GuideLockControls searchId={id} canUnlock={!closed} />
        <GuideDocument
          guide={search.interview_guide}
          district={search.district_name}
          position={positionLabel(search)}
          finalizedOn={formatDate(search.guide_finalized_at ?? search.closed_at)}
        />
      </>
    );
  }

  return (
    <>
      <p style={{ margin: "0 0 8px" }}>
        <Link href={`/searches/${id}`}>← {search.district_name}</Link>
      </p>
      <h1>Interview guide</h1>
      <p className="lede">
        One set of questions for every candidate in this search. The county&apos;s standard questions come first; the leadership
        alignment questions are generated from where the board feels strongly and where candidates differ, across all candidates.
        Finalize the guide before interviews start so everyone is asked the same questions.
      </p>
      {closed && !search.interview_guide ? (
        <p className="notice">This search was closed without an interview guide.</p>
      ) : (
        <GuideEditor searchId={id} guide={search.interview_guide} submittedCandidates={submitted} totalCandidates={candidates.length} />
      )}
    </>
  );
}
