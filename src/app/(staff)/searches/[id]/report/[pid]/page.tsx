import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { formatDate } from "@/lib/labels";
import { getCandidateReport } from "@/lib/reports";
import { isUuid, loadSearch, positionLabel } from "@/lib/searches";
import { CandidateReportView } from "./CandidateReportView";

export const metadata: Metadata = { title: "Alignment report | Leadership Alignment" };

export default async function CandidateReportPage({ params }: { params: Promise<{ id: string; pid: string }> }) {
  const { id, pid } = await params;
  const { user, supabase } = await requireStaff();
  if (!isUuid(pid)) notFound();
  const loaded = await loadSearch(supabase, id);
  if (!loaded) notFound();
  const { search, participants } = loaded;
  if (!search.board_round_closed_at) redirect(`/searches/${id}`);

  const result = await getCandidateReport(supabase, search, participants, pid);
  if (!result) notFound();
  const { snapshot, frozen } = result;
  const name = snapshot.candidateName;

  await logActivity(user.id, "report_viewed", { district: search.district_name, report: `Alignment report: ${name}` }, id);

  return (
    <CandidateReportView
      snapshot={snapshot}
      frozen={frozen}
      meta={`${search.district_name} · ${positionLabel(search)} search · ${snapshot.responded} of ${snapshot.invited} trustees responded · Candidate submitted ${formatDate(snapshot.candidateSubmittedAt)}`}
      backHref={`/searches/${id}`}
      guide={search.guide_finalized_at ? search.interview_guide : null}
      guideHref={`/searches/${id}/interview-guide`}
    />
  );
}
