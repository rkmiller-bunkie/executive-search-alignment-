import Image from "next/image";
import type { InterviewGuide } from "@/lib/guide";

/** The printable interview guide. The facilitator notes are hidden in print. */
export function GuideDocument({ guide, district, position, finalizedOn }: { guide: InterviewGuide; district: string; position: string; finalizedOn: string }) {
  let n = 0;
  return (
    <article className="report guide-doc">
      <div className="report-top">
        <div className="logo">
          <Image src="/scoe-logo.jpg" alt="Shasta County Office of Education" width={964} height={338} />
        </div>
        <span className="conf">Confidential: interview panel use only</span>
      </div>
      <p className="report-meta">
        {district} · {position} search · Finalized {finalizedOn}
      </p>
      <h1 className="report-title">Interview guide</h1>

      <div className="guide-instr">
        <b>Ask every candidate the same questions, in the same order.</b> Use the follow-up prompts as written, and record notes
        under each question.
      </div>
      <div className="guide-fill print-only">
        <span>Candidate: ______________________________</span>
        <span>Interviewer: ______________________</span>
        <span>Date: ____________</span>
      </div>

      <section className="rsec">
        <h2>Part 1: County standard questions</h2>
        {guide.standardQuestions.length === 0 ? (
          <p className="lede">Use the county&apos;s standard interview questions (provided separately).</p>
        ) : (
          guide.standardQuestions.map((q) => {
            n += 1;
            return (
              <div className="gq" key={`s-${n}`}>
                <p className="gq-text">
                  <b>{n}.</b> {q}
                </p>
                <div className="gq-notes print-only" />
              </div>
            );
          })
        )}
      </section>

      {guide.topics.length > 0 && (
        <section className="rsec">
          <h2>Part 2: Leadership alignment questions</h2>
          <p className="lede">These supplement the standard questions. Every candidate is asked all of them.</p>
          {guide.topics.map((t) => {
            n += 1;
            return (
              <div className="gq" key={t.id}>
                <p className="gq-text">
                  <b>{n}.</b> {t.question}
                </p>
                {t.probes.length > 0 && (
                  <ul className="gq-probes">
                    {t.probes.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
                <p className="why no-print">
                  <span className="pill">Facilitator only</span> {t.title}: {t.why}
                </p>
                <div className="gq-notes print-only" />
              </div>
            );
          })}
        </section>
      )}

      <footer className="report-foot">
        Part 2 questions were generated from the board&apos;s and candidates&apos; leadership alignment assessments ({guide.candidateCount}{" "}
        candidate{guide.candidateCount === 1 ? "" : "s"}) and worded so they don&apos;t indicate a preferred answer. Prepared by the
        Shasta County Office of Education search facilitator.
      </footer>
    </article>
  );
}
