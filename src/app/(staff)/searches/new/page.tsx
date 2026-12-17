import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { staffDirectory } from "@/lib/searches";
import { NewSearchForm } from "./NewSearchForm";

export const metadata: Metadata = { title: "New search | Leadership Alignment" };

export default async function NewSearchPage() {
  const { user } = await requireStaff();
  const staff = (await staffDirectory()).filter((s) => !s.name.endsWith("(deactivated)"));
  return (
    <>
      <p style={{ margin: "0 0 8px" }}>
        <Link href="/dashboard">← Searches</Link>
      </p>
      <h1>New search</h1>
      <p className="lede">Start a search for one district and one position.</p>
      <NewSearchForm staff={staff} meId={user.id} />
    </>
  );
}
