import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken, isWellFormedToken } from "@/lib/links";
import { PARTICIPANT_COLUMNS, SEARCH_COLUMNS, type Participant, type Search } from "@/lib/searches";

export type LinkCheck =
  | { state: "ok"; participant: Participant; search: Search }
  | { state: "invalid" | "submitted" | "expired" | "closed" | "error" };

/**
 * Looks up a private link on the server with the service role. Board members
 * and candidates never get direct database access; this is the only door.
 */
export async function checkLink(token: string): Promise<LinkCheck> {
  if (!isWellFormedToken(token)) return { state: "invalid" };
  const admin = createAdminClient();

  const { data: participant, error: pError } = await admin
    .from("participants")
    .select(PARTICIPANT_COLUMNS)
    .eq("token_hash", hashToken(token))
    .maybeSingle<Participant>();
  if (pError) {
    console.error("[checkLink] participant query failed", pError);
    return { state: "error" };
  }
  if (!participant) return { state: "invalid" };
  if (participant.status === "submitted") return { state: "submitted" };

  const { data: search, error: sError } = await admin
    .from("searches")
    .select(SEARCH_COLUMNS)
    .eq("id", participant.search_id)
    .maybeSingle<Search>();
  if (sError) {
    console.error("[checkLink] search query failed", sError);
    return { state: "error" };
  }
  if (!search || search.status === "closed") return { state: "closed" };
  if (participant.kind === "board" && search.board_round_closed_at) return { state: "closed" };

  if (!participant.link_expires_at || new Date(participant.link_expires_at).getTime() <= Date.now()) {
    return { state: "expired" };
  }
  return { state: "ok", participant, search };
}
