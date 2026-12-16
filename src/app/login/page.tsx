import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/auth";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Staff sign-in | Leadership Alignment" };

const NOTICES: Record<string, string> = {
  inactive: "This account has been deactivated. Contact your administrator if you need access.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const staff = await getStaff();
  if (staff?.profile.active) redirect("/dashboard");

  const { error } = await searchParams;
  const notice = error ? NOTICES[error] : undefined;

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <svg className="ridge" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 300 L0 240 L160 200 L300 225 L470 175 L640 40 L740 120 L800 150 L800 300Z" fill="#0a4560" />
          <path d="M0 300 L0 262 L180 228 L330 250 L520 205 L700 240 L800 228 L800 300Z" fill="#083a50" />
        </svg>
        <div className="inner">
          <p className="svc">Shasta County Office of Education · Executive Search Services</p>
          <h1>Leadership Alignment</h1>
          <p className="lead">
            Helping school boards and leadership candidates talk honestly about what a district needs and how a
            leader works.
          </p>
          <ol className="route">
            <li>
              <span className="n">1</span>
              <div>
                <b>Set up the search</b>
                <span>Choose the position and the questions that fit it.</span>
              </div>
            </li>
            <li>
              <span className="n">2</span>
              <div>
                <b>Board assessment</b>
                <span>Each trustee shares what the district needs.</span>
              </div>
            </li>
            <li>
              <span className="n">3</span>
              <div>
                <b>Candidate assessment</b>
                <span>Candidates share how they lead, and alignment reports guide the interviews.</span>
              </div>
            </li>
          </ol>
        </div>
      </div>

      <div className="auth-side">
        <div className="auth-box">
          <Image className="logo" src="/scoe-logo.jpg" alt="Shasta County Office of Education" width={964} height={338} priority />
          <h2>Staff sign-in</h2>
          <p className="sub">For county staff running executive searches.</p>
          <SignInForm notice={notice} />
          <p className="help">Forgot your password? Contact your administrator to have it reset.</p>
          <div className="visitor">
            <b>Board member or candidate?</b>
            You don&apos;t need an account. Use the private link your search facilitator sent you to open your
            assessment.
          </div>
          <footer>Access is limited to authorized county staff. Activity is logged.</footer>
        </div>
      </div>
    </div>
  );
}
