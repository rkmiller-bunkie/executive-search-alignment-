import { redirect } from "next/navigation";

// The site's front door is the staff sign-in page.
export default function Home() {
  redirect("/login");
}
