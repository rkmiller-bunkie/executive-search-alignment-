import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PositionType, QuestionSetup } from "@/lib/questions";
import type { InterviewGuide } from "@/lib/guide";

export type SearchStatus = "setting_up" | "board_assessment" | "candidate_assessment" | "closed";

export type Search = {
  id: string;
  district_name: string;
  position_type: PositionType;
  position_title: string | null;
  facilitator_id: string | null;
  start_date: string | null;
  target_date: string | null;
  status: SearchStatus;
  question_setup: QuestionSetup;
  board_round_closed_at: string | null;
  closed_at: string | null;
  delete_after: string | null;
  interview_guide: InterviewGuide | null;
  guide_finalized_at: string | null;
  created_at: string;
};

export type Participant = {
  id: string;
  search_id: string;
  kind: "board" | "candidate";
  name: string;
  email: string | null;
  token_hash: string | null;
  link_expires_at: string | null;
  status: "not_sent" | "sent" | "submitted" | "expired";
  sent_at: string | null;
  submitted_at: string | null;
  created_at: string;
};

export type DisplayStatus = "not_sent" | "sent" | "expiring" | "expired" | "submitted";

export const SEARCH_COLUMNS =
  "id, district_name, position_type, position_title, facilitator_id, start_date, target_date, status, question_setup, board_round_closed_at, closed_at, delete_after, interview_guide, guide_finalized_at, created_at";

export const PARTICIPANT_COLUMNS =
  "id, search_id, kind, name, email, token_hash, link_expires_at, status, sent_at, submitted_at, created_at";

export function isUuid(v: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

/** Status as people should see it right now. Expiry is worked out from the date, not stored. */
export function displayStatus(p: Participant, reminderDays: number, now = new Date()): DisplayStatus {
  if (p.status === "submitted") return "submitted";
  if (!p.token_hash || !p.link_expires_at) return "not_sent";
  const expires = new Date(p.link_expires_at).getTime();
  if (expires <= now.getTime()) return "expired";
  if (expires - now.getTime() <= reminderDays * 86_400_000) return "expiring";
  return "sent";
}

/** Thrown when the database itself fails, so it isn't mistaken for "not found". */
export class DatabaseError extends Error {
  constructor(what: string, detail: string) {
    super(`Database error while loading ${what}: ${detail}`);
    this.name = "DatabaseError";
  }
}

/** Returns null only when the search really doesn't exist. Database failures throw. */
export async function loadSearch(supabase: SupabaseClient, id: string) {
  if (!isUuid(id)) return null;
  const { data: search, error } = await supabase.from("searches").select(SEARCH_COLUMNS).eq("id", id).maybeSingle<Search>();
  if (error) {
    console.error("[loadSearch] search query failed", error);
    throw new DatabaseError("the search", error.message);
  }
  if (!search) return null;
  const { data: participants, error: pError } = await supabase
    .from("participants")
    .select(PARTICIPANT_COLUMNS)
    .eq("search_id", id)
    .order("created_at", { ascending: true })
    .returns<Participant[]>();
  if (pError) {
    console.error("[loadSearch] participants query failed", pError);
    throw new DatabaseError("participants", pError.message);
  }
  return { search, participants: participants ?? [] };
}

/** Names of active staff, for choosing and showing facilitators. */
export async function staffDirectory(): Promise<{ id: string; name: string }[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, email, full_name, active")
    .order("full_name", { ascending: true });
  return (data ?? []).map((p) => ({
    id: p.id as string,
    name: ((p.full_name as string | null) || (p.email as string)) + (p.active ? "" : " (deactivated)"),
  }));
}

export async function readSetting<T>(supabase: SupabaseClient, key: string, fallback: T): Promise<T> {
  const { data } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T | undefined) ?? fallback;
}

/** Question setup is locked once any private link has been created. */
export function setupLocked(participants: Participant[]): boolean {
  return participants.some((p) => p.token_hash || p.status === "submitted");
}

export function positionLabel(search: Pick<Search, "position_type" | "position_title">): string {
  if (search.position_title) return search.position_title;
  return (
    {
      superintendent_principal: "Superintendent/Principal",
      superintendent: "Superintendent",
      principal: "Principal",
      other: "district leader",
    } as const
  )[search.position_type];
}
