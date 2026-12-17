"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { checkLink } from "@/lib/assessment";
import { logActivity } from "@/lib/activity";
import { validateAnswers } from "@/lib/questions";

export type SubmitResult = { ok?: boolean; error?: string; closed?: boolean };

export async function submitAssessment(token: string, answersJson: string): Promise<SubmitResult> {
  const link = await checkLink(token);
  if (link.state === "submitted") return { ok: true };
  if (link.state !== "ok") {
    return {
      closed: link.state !== "error",
      error:
        link.state === "expired"
          ? "This link expired before your answers were saved. Please contact your search facilitator for a new link."
          : link.state === "error"
            ? "Your answers couldn't be saved because of a problem on our end. Please keep this page open and try again in a few minutes."
            : "This link is no longer active, so your answers couldn't be saved. Please contact your search facilitator.",
    };
  }
  const { participant, search } = link;

  let parsed: unknown;
  try {
    parsed = JSON.parse(answersJson);
  } catch {
    return { error: "Your answers couldn't be read. Please try again." };
  }
  const result = validateAnswers(search.question_setup, parsed);
  if (!result.ok) return { error: result.error };

  const admin = createAdminClient();
  const now = new Date().toISOString();

  // participant_id is unique, so a double submit can only save once.
  const { error: insertError } = await admin.from("responses").insert({
    participant_id: participant.id,
    search_id: search.id,
    answers: result.answers,
    submitted_at: now,
  });
  if (insertError) {
    if (insertError.code === "23505") return { ok: true };
    console.error("[assessment] response insert failed", insertError);
    return { error: "Your answers couldn't be saved. Please try again in a moment." };
  }

  // Mark submitted. The link stays recognisable so reopening it shows
  // "already submitted" instead of an error, but it can't submit again.
  await admin.from("participants").update({ status: "submitted", submitted_at: now }).eq("id", participant.id);

  // When the last trustee submits, the board round closes on its own.
  if (participant.kind === "board") {
    const { data: board } = await admin
      .from("participants")
      .select("status")
      .eq("search_id", search.id)
      .eq("kind", "board");
    if (board && board.length > 0 && board.every((b) => b.status === "submitted")) {
      await admin.from("searches").update({ board_round_closed_at: now }).eq("id", search.id).is("board_round_closed_at", null);
    }
  }

  await logActivity(null, "response_submitted", { district: search.district_name, name: participant.name, kind: participant.kind }, search.id);
  return { ok: true };
}
