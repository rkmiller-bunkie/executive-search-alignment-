"use server";

import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { presetSetup, type PositionType } from "@/lib/questions";
import { isUuid } from "@/lib/searches";

export type NewSearchState = { error?: string };

const POSITIONS: PositionType[] = ["superintendent_principal", "superintendent", "principal", "other"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function createSearch(_prev: NewSearchState, formData: FormData): Promise<NewSearchState> {
  const { user, supabase } = await requireStaff();

  const district = String(formData.get("district_name") ?? "").trim().slice(0, 200);
  const position = String(formData.get("position_type") ?? "") as PositionType;
  const title = String(formData.get("position_title") ?? "").trim().slice(0, 120);
  const facilitator = String(formData.get("facilitator_id") ?? "");
  const start = String(formData.get("start_date") ?? "");
  const target = String(formData.get("target_date") ?? "");

  if (!district) return { error: "Enter the district's name." };
  if (!POSITIONS.includes(position)) return { error: "Choose a position type." };
  if (facilitator && !isUuid(facilitator)) return { error: "Choose a facilitator from the list." };
  if ((start && !DATE_RE.test(start)) || (target && !DATE_RE.test(target))) return { error: "Dates must be valid dates." };
  if (start && target && target < start) return { error: "The target date can't be before the start date." };

  const { data, error } = await supabase
    .from("searches")
    .insert({
      district_name: district,
      position_type: position,
      position_title: title || null,
      facilitator_id: facilitator || user.id,
      start_date: start || null,
      target_date: target || null,
      question_setup: presetSetup(position),
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) return { error: `The search could not be created: ${error?.message}` };

  await logActivity(user.id, "search_created", { district }, data.id);
  redirect(`/searches/${data.id}/setup?new=1`);
}
