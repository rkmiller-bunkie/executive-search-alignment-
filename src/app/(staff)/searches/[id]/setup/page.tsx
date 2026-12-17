import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { loadSearch, setupLocked } from "@/lib/searches";
import { SetupEditor } from "./SetupEditor";

export const metadata: Metadata = { title: "Question setup | Leadership Alignment" };

export default async function SetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const { supabase } = await requireStaff();
  const loaded = await loadSearch(supabase, id);
  if (!loaded) notFound();
  const { search, participants } = loaded;
  if (setupLocked(participants) || search.status === "closed") redirect(`/searches/${id}`);

  return (
    <>
      <p style={{ margin: "0 0 8px" }}>
        <Link href={`/searches/${id}`}>← {search.district_name}</Link>
      </p>
      <h1>Choose the questions</h1>
      <p className="lede">
        {isNew ? "Search created. " : ""}Start from the position preset, then turn items on or off or add your own. Board and
        candidate versions always use the same items, and questions lock once the first private link is created.
      </p>
      <SetupEditor searchId={id} positionType={search.position_type} initial={search.question_setup} />
    </>
  );
}
