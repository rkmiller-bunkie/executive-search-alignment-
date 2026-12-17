import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Answers } from "@/lib/questions";
import { scoreBoard, scoreCandidate, trusteeLabels, type BoardReport, type CandidateReport, type Respondent } from "@/lib/scoring";
import type { Participant, Search } from "@/lib/searches";

type ResponseRow = { participant_id: string; answers: Answers; submitted_at: string };

export type BoardSnapshot = {
  report: BoardReport;
  invited: number;
  responded: number;
  generatedAt: string;
};

export type CandidateSnapshot = {
  report: CandidateReport;
  candidateName: string;
  candidateSubmittedAt: string;
  invited: number;
  responded: number;
  generatedAt: string;
};

export async function loadResponses(supabase: SupabaseClient, searchId: string): Promise<ResponseRow[]> {
  const { data } = await supabase
    .from("responses")
    .select("participant_id, answers, submitted_at")
    .eq("search_id", searchId)
    .returns<ResponseRow[]>();
  return data ?? [];
}

function boardRespondents(participants: Participant[], responses: ResponseRow[]): Respondent[] {
  const board = participants.filter((p) => p.kind === "board");
  const labels = trusteeLabels(board);
  const byId = new Map(responses.map((r) => [r.participant_id, r]));
  return board
    .filter((p) => byId.has(p.id))
    .map((p) => ({ label: labels.get(p.id)!, answers: byId.get(p.id)!.answers }))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}

export function buildBoardSnapshot(search: Search, participants: Participant[], responses: ResponseRow[]): BoardSnapshot {
  const respondents = boardRespondents(participants, responses);
  return {
    report: scoreBoard(search.question_setup, respondents),
    invited: participants.filter((p) => p.kind === "board").length,
    responded: respondents.length,
    generatedAt: new Date().toISOString(),
  };
}

export function buildCandidateSnapshot(
  search: Search,
  participants: Participant[],
  responses: ResponseRow[],
  candidateId: string,
): CandidateSnapshot | null {
  const candidate = participants.find((p) => p.id === candidateId && p.kind === "candidate");
  const response = responses.find((r) => r.participant_id === candidateId);
  if (!candidate || !response) return null;
  const respondents = boardRespondents(participants, responses);
  return {
    report: scoreCandidate(search.question_setup, respondents, response.answers),
    candidateName: candidate.name,
    candidateSubmittedAt: response.submitted_at,
    invited: participants.filter((p) => p.kind === "board").length,
    responded: respondents.length,
    generatedAt: new Date().toISOString(),
  };
}

/** Frozen copy if the search is closed, otherwise calculated now. */
export async function getBoardReport(supabase: SupabaseClient, search: Search, participants: Participant[]) {
  if (search.status === "closed") {
    const { data } = await supabase
      .from("report_snapshots")
      .select("data")
      .eq("search_id", search.id)
      .eq("kind", "board_alignment")
      .order("frozen_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data?.data) return { snapshot: data.data as BoardSnapshot, frozen: true };
  }
  const responses = await loadResponses(supabase, search.id);
  return { snapshot: buildBoardSnapshot(search, participants, responses), frozen: false };
}

export async function getCandidateReport(supabase: SupabaseClient, search: Search, participants: Participant[], candidateId: string) {
  if (search.status === "closed") {
    const { data } = await supabase
      .from("report_snapshots")
      .select("data")
      .eq("search_id", search.id)
      .eq("participant_id", candidateId)
      .eq("kind", "candidate_alignment")
      .order("frozen_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data?.data) return { snapshot: data.data as CandidateSnapshot, frozen: true };
  }
  const responses = await loadResponses(supabase, search.id);
  const snapshot = buildCandidateSnapshot(search, participants, responses, candidateId);
  return snapshot ? { snapshot, frozen: false } : null;
}
