import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { getBoardReport } from "@/lib/reports";
import { loadSearch, positionLabel } from "@/lib/searches";
import { BoardReportView } from "./BoardReportView";

export const metadata: Metadata = { title: "Board alignment check | Leadership Alignment" };

export default async function BoardReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, supabase } = await requireStaff();
  const loaded = await loadSearch(supabase, id);
  if (!loaded) notFound();
  const { search, participants } = loaded;
  if (!search.board_round_closed_at) redirect(`/searches/${id}`);

  const { snapshot, frozen } = await getBoardReport(supabase, search, participants);
  await logActivity(user.id, "report_viewed", { district: search.district_name, report: "Board alignment check" }, id);

  return (
    <BoardReportView
      snapshot={snapshot}
      frozen={frozen}
      meta={`${search.district_name} · ${positionLabel(search)} search · ${snapshot.responded} of ${snapshot.invited} trustees responded`}
      backHref={`/searches/${id}`}
    />
  );
}
