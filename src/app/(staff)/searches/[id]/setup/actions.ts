"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { validateSetup } from "@/lib/questions";
import { PARTICIPANT_COLUMNS, isUuid, setupLocked, type Participant } from "@/lib/searches";

export type SaveSetupResult = { ok?: boolean; error?: string };

export async function saveSetup(searchId: string, setupJson: string): Promise<SaveSetupResult> {
  const { user, supabase } = await requireStaff();
  if (!isUuid(searchId)) return { error: "That search could not be found." };

  let parsed: unknown;
  try {
    parsed = JSON.parse(setupJson);
  } catch {
    return { error: "The question setup could not be read." };
  }
  const result = validateSetup(parsed);
  if (!result.ok) return { error: result.error };

  const { data: search } = await supabase.from("searches").select("id, district_name, status").eq("id", searchId).maybeSingle();
  if (!search) return { error: "That search could not be found." };
  if (search.status === "closed") return { error: "This search is closed." };

  const { data: participants } = await supabase
    .from("participants")
    .select(PARTICIPANT_COLUMNS)
    .eq("search_id", searchId)
    .returns<Participant[]>();
  if (setupLocked(participants ?? [])) {
    return { error: "Questions are locked because private links have already been created." };
  }

  const { error } = await supabase.from("searches").update({ question_setup: result.setup }).eq("id", searchId);
  if (error) return { error: `Could not save: ${error.message}` };

  await logActivity(user.id, "setup_saved", { district: search.district_name, tradeoffs: result.setup.pairs.length }, searchId);
  revalidatePath(`/searches/${searchId}`);
  return { ok: true };
}
