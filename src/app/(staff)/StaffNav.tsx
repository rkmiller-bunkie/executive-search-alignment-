"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function StaffNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const links = [
    { href: "/dashboard", label: "Searches" },
    ...(isAdmin ? [{ href: "/admin/staff", label: "Staff" }, { href: "/admin/activity", label: "Activity" }, { href: "/admin/settings", label: "Settings" }] : []),
    { href: "/change-password", label: "Change password" },
  ];
  return (
    <>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </>
  );
}
