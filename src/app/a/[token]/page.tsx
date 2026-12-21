import type { Metadata } from "next";
import Image from "next/image";
import { checkLink } from "@/lib/assessment";
import { AssessmentForm } from "./AssessmentForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Leadership assessment | Shasta County Office of Education",
  robots: { index: false, follow: false },
};

const STATES = {
  invalid: {
    title: "This link isn't working",
    body: "It may have been replaced by a newer link, or the assessment may be closed. Please use the most recent link from your search facilitator, or contact them for a new one.",
  },
  submitted: {
    title: "Your assessment has been submitted",
    body: "Thank you. Your responses were received, and there's nothing more you need to do.",
  },
  expired: {
    title: "This link has expired",
    body: "Please contact your search facilitator for a new link.",
  },
  error: {
    title: "Something went wrong on our end",
    body: "Your link is fine, but the assessment couldn't be loaded right now. Please try again in a little while. If it keeps happening, contact your search facilitator.",
  },
  closed: {
    title: "This assessment is closed",
    body: "Responses are no longer being collected. If you think this is a mistake, please contact your search facilitator.",
  },
} as const;

export default async function AssessmentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await checkLink(token);

  return (
    <div className="assess">
      <div className="assess-banner">Confidential. Please don&apos;t share this page&apos;s link.</div>
      <header className="assess-head">
        <div className="assess-wrap">
          <div className="assess-org">
            <Image src="/scoe-logo.jpg" alt="Shasta County Office of Education" width={964} height={338} priority />
            <span>Executive Search Services</span>
          </div>
          {link.state === "ok" ? (
            <>
              <h1>{link.participant.kind === "board" ? "Board leadership priorities" : "Leadership profile assessment"}</h1>
              <p>
                {link.search.district_name} ·{" "}
                {link.participant.kind === "board"
                  ? "Each trustee completes this individually. Answer for what this district needs from its next leader over the next three years."
                  : "Answer for how you actually lead, not how you think the district wants you to lead. Leadership means having a greater strength on one side of each pair than the other."}
              </p>
            </>
          ) : (
            <h1>{STATES[link.state].title}</h1>
          )}
        </div>
      </header>

      {link.state === "ok" ? (
        <AssessmentForm
          token={token}
          role={link.participant.kind}
          name={link.participant.name}
          setup={link.search.question_setup}
        />
      ) : (
        <div className="assess-wrap" style={{ paddingBlock: 36 }}>
          <p style={{ fontSize: 18, maxWidth: "60ch" }}>{STATES[link.state].body}</p>
        </div>
      )}
    </div>
  );
}
