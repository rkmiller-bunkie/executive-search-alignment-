"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildBoardSnapshot, buildCandidateSnapshot, loadResponses } from "@/lib/reports";
import { isUuid, loadSearch, readSetting } from "@/lib/searches";

export type LifecycleState = { error?: string; ok?: string };

/** Pacific calendar date N months from today, as YYYY-MM-DD. */
function monthsFromToday(months: number): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

export async function closeSearch(_prev: LifecycleState, formData: FormData): Promise<LifecycleState> {
  const { user, supabase } = await requireStaff();
  const id = String(formData.get("search_id") ?? "");
  const loaded = await loadSearch(supabase, id);
  if (!loaded) return { error: "That search could not be found." };
  const { search, participants } = loaded;
  if (search.status === "closed") return { ok: "This search is already closed." };
  if (!search.board_round_closed_at) return { error: "Close the board round before closing the search." };

  const responses = await loadResponses(supabase, id);
  const now = new Date().toISOString();
  const rows: { search_id: string; participant_id: string | null; kind: string; data: unknown; frozen_by: string }[] = [
    { search_id: id, participant_id: null, kind: "board_alignment", data: buildBoardSnapshot(search, participants, responses), frozen_by: user.id },
  ];
  for (const c of participants.filter((p) => p.kind === "candidate" && p.status === "submitted")) {
    const snap = buildCandidateSnapshot(search, participants, responses, c.id);
    if (snap) rows.push({ search_id: id, participant_id: c.id, kind: "candidate_alignment", data: snap, frozen_by: user.id });
  }

  const { error: snapError } = await supabase.from("report_snapshots").insert(rows);
  if (snapError) return { error: `Reports could not be frozen: ${snapError.message}` };

  const months = Number(await readSetting(supabase, "retention_months", 12)) || 12;
  const deleteAfter = monthsFromToday(months);
  const { error } = await supabase
    .from("searches")
    .update({ status: "closed", closed_at: now, delete_after: deleteAfter })
    .eq("id", id);
  if (error) return { error: `The search could not be closed: ${error.message}` };

  // Any links still out stop working.
  await supabase.from("participants").update({ token_hash: null }).eq("search_id", id).neq("status", "submitted");

  await logActivity(user.id, "search_closed", { district: search.district_name, delete_after: deleteAfter }, id);
  revalidatePath(`/searches/${id}`);
  return { ok: `Search closed and reports frozen. Its data will be deleted automatically on or after ${deleteAfter}.` };
}

export async function reopenSearch(_prev: LifecycleState, formData: FormData): Promise<LifecycleState> {
  const { user, supabase } = await requireStaff();
  const id = String(formData.get("search_id") ?? "");
  if (!isUuid(id)) return { error: "That search could not be found." };
  const { data: search } = await supabase.from("searches").select("id, district_name, status").eq("id", id).maybeSingle();
  if (!search) return { error: "That search could not be found." };
  if (search.status !== "closed") return { ok: "This search is already open." };

  // Frozen reports are removed; they are frozen again when the search closes.
  // Snapshots can't be deleted by staff accounts directly, so the server does it.
  const admin = createAdminClient();
  const { error: delError } = await admin.from("report_snapshots").delete().eq("search_id", id);
  if (delError) return { error: `Could not reopen: ${delError.message}` };

  const { error } = await supabase
    .from("searches")
    .update({ status: "candidate_assessment", closed_at: null, delete_after: null })
    .eq("id", id);
  if (error) return { error: `Could not reopen: ${error.message}` };

  await logActivity(user.id, "search_reopened", { district: search.district_name }, id);
  revalidatePath(`/searches/${id}`);
  return { ok: "Search reopened. Reports are live again and will be re-frozen when you close it." };
}

export async function deleteSearchNow(_prev: LifecycleState, formData: FormData): Promise<LifecycleState> {
  const { user, supabase } = await requireAdmin();
  const id = String(formData.get("search_id") ?? "");
  const confirmText = String(formData.get("confirm") ?? "").trim();
  if (!isUuid(id)) return { error: "That search could not be found." };
  const { data: search } = await supabase.from("searches").select("id, district_name").eq("id", id).maybeSingle();
  if (!search) return { error: "That search could not be found." };
  if (confirmText.toLowerCase() !== "delete") return { error: 'Type "delete" to confirm.' };

  const { error } = await supabase.from("searches").delete().eq("id", id);
  if (error) return { error: `Could not delete: ${error.message}` };

  // Responses, links and frozen reports are removed with the search.
  await logActivity(user.id, "search_deleted", { district: search.district_name }, id);
  redirect("/dashboard?deleted=1");
}
