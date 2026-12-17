"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { generateGuide, validateGuide } from "@/lib/guide";
import { loadResponses } from "@/lib/reports";
import { trusteeLabels } from "@/lib/scoring";
import { loadSearch } from "@/lib/searches";

export type GuideResult = { ok?: string; error?: string };

async function load(searchId: string) {
  const staff = await requireStaff();
  const loaded = await loadSearch(staff.supabase, searchId);
  return { ...staff, loaded };
}

export async function generateGuideAction(searchId: string): Promise<GuideResult> {
  const { user, supabase, loaded } = await load(searchId);
  if (!loaded) return { error: "That search could not be found." };
  const { search, participants } = loaded;
  if (search.status === "closed") return { error: "This search is closed." };
  if (search.guide_finalized_at) return { error: "The guide is finalized. Unlock it before regenerating." };
  if (!search.board_round_closed_at) return { error: "The board round must be closed first." };

  const responses = await loadResponses(supabase, search.id);
  const byId = new Map(responses.map((r) => [r.participant_id, r.answers]));
  const boardRows = participants.filter((p) => p.kind === "board" && byId.has(p.id));
  const labels = trusteeLabels(boardRows);
  const board = boardRows.map((p) => ({ label: labels.get(p.id)!, answers: byId.get(p.id)! }));
  const candidates = participants.filter((p) => p.kind === "candidate" && byId.has(p.id)).map((p) => byId.get(p.id)!);
  if (!candidates.length) return { error: "At least one candidate must submit before a guide can be generated." };

  const guide = generateGuide(search.question_setup, board, candidates);
  // Keep any standard questions already entered.
  guide.standardQuestions = search.interview_guide?.standardQuestions ?? [];

  const { error } = await supabase.from("searches").update({ interview_guide: guide }).eq("id", search.id);
  if (error) return { error: `The guide could not be saved: ${error.message}` };
  await logActivity(user.id, "guide_generated", { district: search.district_name, candidates: candidates.length }, search.id);
  revalidatePath(`/searches/${search.id}/interview-guide`);
  return { ok: `Guide generated from ${candidates.length} candidate${candidates.length === 1 ? "" : "s"}.` };
}

export async function saveGuideAction(searchId: string, json: string): Promise<GuideResult> {
  const { user, supabase, loaded } = await load(searchId);
  if (!loaded) return { error: "That search could not be found." };
  const { search } = loaded;
  if (search.status === "closed") return { error: "This search is closed." };
  if (search.guide_finalized_at) return { error: "The guide is finalized. Unlock it to make changes." };

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { error: "The guide could not be read." };
  }
  const result = validateGuide(parsed);
  if (!result.ok) return { error: result.error };

  const { error } = await supabase.from("searches").update({ interview_guide: result.guide }).eq("id", search.id);
  if (error) return { error: `The guide could not be saved: ${error.message}` };
  await logActivity(user.id, "guide_saved", { district: search.district_name }, search.id);
  revalidatePath(`/searches/${search.id}/interview-guide`);
  return { ok: "Guide saved." };
}

export async function finalizeGuideAction(searchId: string): Promise<GuideResult> {
  const { user, supabase, loaded } = await load(searchId);
  if (!loaded) return { error: "That search could not be found." };
  const { search } = loaded;
  if (!search.interview_guide) return { error: "Generate the guide first." };
  if (search.guide_finalized_at) return { ok: "The guide is already finalized." };
  const v = validateGuide(search.interview_guide);
  if (!v.ok) return { error: v.error };

  const { error } = await supabase.from("searches").update({ guide_finalized_at: new Date().toISOString() }).eq("id", search.id);
  if (error) return { error: `The guide could not be finalized: ${error.message}` };
  await logActivity(user.id, "guide_finalized", { district: search.district_name }, search.id);
  revalidatePath(`/searches/${search.id}/interview-guide`);
  revalidatePath(`/searches/${search.id}`);
  return { ok: "Guide finalized. Every candidate will be asked these questions." };
}

export async function unlockGuideAction(searchId: string): Promise<GuideResult> {
  const { user, supabase, loaded } = await load(searchId);
  if (!loaded) return { error: "That search could not be found." };
  const { search } = loaded;
  if (search.status === "closed") return { error: "This search is closed." };
  const { error } = await supabase.from("searches").update({ guide_finalized_at: null }).eq("id", search.id);
  if (error) return { error: `The guide could not be unlocked: ${error.message}` };
  await logActivity(user.id, "guide_unlocked", { district: search.district_name }, search.id);
  revalidatePath(`/searches/${search.id}/interview-guide`);
  return { ok: "Guide unlocked. If any interviews have already happened, every candidate should still get the same questions." };
}
