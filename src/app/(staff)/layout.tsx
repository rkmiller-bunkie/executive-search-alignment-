import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/auth";
import { signOut } from "@/app/login/actions";
import { StaffNav } from "./StaffNav";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  const { profile } = staff;
  const forcedChange = profile.must_change_password;

  return (
    <>
      <header className="topbar">
        <Link className="brand" href="/dashboard">
          <Image src="/scoe-logo.jpg" alt="Shasta County Office of Education" width={964} height={338} />
          <span>Leadership Alignment</span>
        </Link>
        <nav aria-label="Staff">
          {!forcedChange && <StaffNav isAdmin={profile.role === "admin"} />}
          <span className="who">{profile.full_name || profile.email}</span>
          <form action={signOut}>
            <button className="btn ghost small" type="submit">
              Sign out
            </button>
          </form>
        </nav>
      </header>
      <main className="main">{children}</main>
    </>
  );
}
