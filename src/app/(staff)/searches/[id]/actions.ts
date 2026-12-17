"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { assessmentUrl, hashToken, newToken, siteOrigin } from "@/lib/links";
import { invitationMessage, reminderMessage } from "@/lib/messages";
import {
  PARTICIPANT_COLUMNS,
  SEARCH_COLUMNS,
  isUuid,
  positionLabel,
  readSetting,
  staffDirectory,
  type Participant,
  type Search,
} from "@/lib/searches";

export type ParticipantActionState = {
  ok?: string;
  error?: string;
  message?: { forName: string; subject: string; body: string; link: string; expires: string };
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function participantAction(
  _prev: ParticipantActionState,
  formData: FormData,
): Promise<ParticipantActionState> {
  const { user, supabase } = await requireStaff();
  const intent = String(formData.get("intent") ?? "");
  const searchId = String(formData.get("search_id") ?? "");
  if (!isUuid(searchId)) return { error: "That search could not be found." };

  const { data: search } = await supabase.from("searches").select(SEARCH_COLUMNS).eq("id", searchId).maybeSingle<Search>();
  if (!search) return { error: "That search could not be found." };
  if (search.status === "closed") return { error: "This search is closed." };
  const path = `/searches/${searchId}`;

  // ---- Add a trustee or candidate --------------------------------------
  if (intent === "add") {
    const kind = formData.get("kind") === "candidate" ? "candidate" : "board";
    if (kind === "board" && search.board_round_closed_at) return { error: "The board round is closed, so no more trustees can be added." };
    if (kind === "candidate" && !search.board_round_closed_at) return { error: "Candidates can be added once the board round is closed." };
    const label = kind === "board" ? "trustee" : "candidate";
    const name = String(formData.get("name") ?? "").trim().slice(0, 120);
    const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
    if (!name) return { error: `Enter the ${label}'s name.` };
    if (email && !EMAIL_RE.test(email)) return { error: "That email address doesn't look right." };
    const { error } = await supabase.from("participants").insert({ search_id: searchId, kind, name, email: email || null });
    if (error) return { error: `Could not add the ${label}: ${error.message}` };
    await logActivity(user.id, "participant_added", { district: search.district_name, name, kind }, searchId);
    revalidatePath(path);
    return { ok: `${name} was added. Create their link when you're ready to send it.` };
  }

  const participantId = String(formData.get("participant_id") ?? "");
  if (!isUuid(participantId)) return { error: "That person could not be found." };
  const { data: p } = await supabase
    .from("participants")
    .select(PARTICIPANT_COLUMNS)
    .eq("id", participantId)
    .eq("search_id", searchId)
    .maybeSingle<Participant>();
  if (!p) return { error: "That person could not be found." };

  // ---- Remove -----------------------------------------------------------
  if (intent === "remove") {
    if (p.status === "submitted") return { error: "Submitted assessments can't be removed." };
    const { error } = await supabase.from("participants").delete().eq("id", p.id);
    if (error) return { error: `Could not remove ${p.name}: ${error.message}` };
    await logActivity(user.id, "participant_removed", { district: search.district_name, name: p.name }, searchId);
    revalidatePath(path);
    return { ok: `${p.name} was removed.` };
  }

  // ---- Create an invitation link, or a fresh link for a reminder ----------
  if (intent === "invite" || intent === "remind") {
    if (p.status === "submitted") return { error: `${p.name} has already submitted.` };
    if (p.kind === "board" && search.board_round_closed_at) return { error: "The board round is closed." };
    if (p.kind === "candidate" && !search.board_round_closed_at) {
      return { error: "Candidate links unlock once the board round is closed." };
    }

    const days = Number(await readSetting(supabase, "link_days", 14)) || 14;
    const token = newToken();
    const expires = new Date(Date.now() + days * 86_400_000).toISOString();
    const now = new Date().toISOString();

    // Replacing token_hash immediately disables any earlier link.
    const { error } = await supabase
      .from("participants")
      .update({ token_hash: hashToken(token), link_expires_at: expires, status: "sent", sent_at: now })
      .eq("id", p.id);
    if (error) return { error: `Could not create the link: ${error.message}` };

    const nextStatus = p.kind === "board" ? "board_assessment" : "candidate_assessment";
    if (search.status === "setting_up" || (nextStatus === "candidate_assessment" && search.status === "board_assessment")) {
      await supabase.from("searches").update({ status: nextStatus }).eq("id", searchId);
    }

    const link = assessmentUrl(await siteOrigin(), token);
    const staff = await staffDirectory();
    const facilitator =
      staff.find((s) => s.id === (search.facilitator_id ?? user.id))?.name.replace(" (deactivated)", "") ?? "Search facilitator";
    const ctx = {
      kind: p.kind,
      name: p.name,
      district: search.district_name,
      position: positionLabel(search),
      link,
      expiresAt: expires,
      facilitator,
    };
    const msg = intent === "invite" ? invitationMessage(ctx) : reminderMessage(ctx);

    await logActivity(user.id, intent === "invite" ? "link_created" : "reminder_link_created", {
      district: search.district_name,
      name: p.name,
      kind: p.kind,
    }, searchId);
    revalidatePath(path);
    return { message: { forName: p.name, subject: msg.subject, body: msg.body, link, expires } };
  }

  return { error: "Unknown action." };
}

export type RoundState = { error?: string; ok?: string };

export async function closeBoardRound(_prev: RoundState, formData: FormData): Promise<RoundState> {
  const { user, supabase } = await requireStaff();
  const searchId = String(formData.get("search_id") ?? "");
  if (!isUuid(searchId)) return { error: "That search could not be found." };

  const { data: search } = await supabase.from("searches").select(SEARCH_COLUMNS).eq("id", searchId).maybeSingle<Search>();
  if (!search) return { error: "That search could not be found." };
  if (search.board_round_closed_at) return { ok: "The board round is already closed." };

  const { count } = await supabase
    .from("participants")
    .select("id", { count: "exact", head: true })
    .eq("search_id", searchId)
    .eq("kind", "board")
    .eq("status", "submitted");
  if (!count) return { error: "At least one trustee must submit before the board round can close." };

  const { error } = await supabase
    .from("searches")
    .update({ board_round_closed_at: new Date().toISOString() })
    .eq("id", searchId);
  if (error) return { error: `Could not close the board round: ${error.message}` };

  // Any outstanding board links stop working.
  await supabase
    .from("participants")
    .update({ token_hash: null })
    .eq("search_id", searchId)
    .eq("kind", "board")
    .neq("status", "submitted");

  await logActivity(user.id, "board_round_closed", { district: search.district_name, submitted: count }, searchId);
  revalidatePath(`/searches/${searchId}`);
  return { ok: "The board round is closed." };
}
