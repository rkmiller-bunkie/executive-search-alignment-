import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/labels";
import { StaffManager, type StaffRow } from "./StaffManager";

export const metadata: Metadata = { title: "Staff | Leadership Alignment" };

export default async function StaffPage() {
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, active, must_change_password, created_at")
    .order("active", { ascending: false })
    .order("full_name", { ascending: true });

  const rows: StaffRow[] = (data ?? []).map((p) => ({
    id: p.id,
    email: p.email,
    full_name: p.full_name,
    role: p.role,
    active: p.active,
    must_change_password: p.must_change_password,
    created: formatDate(p.created_at),
  }));

  return (
    <>
      <h1>Staff</h1>
      <p className="lede">
        Create accounts for county staff working on searches, reset forgotten passwords, and deactivate anyone who
        leaves the work. Deactivated accounts keep their history.
      </p>
      {error && <p className="notice warn">Staff could not be loaded: {error.message}</p>}
      <StaffManager rows={rows} meId={user.id} />
    </>
  );
}
