import Image from "next/image";
import type { InterviewGuide } from "@/lib/guide";

/** The printable list of suggested questions. Facilitator notes are hidden in print. */
export function GuideDocument({ guide, district, position, finalizedOn }: { guide: InterviewGuide; district: string; position: string; finalizedOn: string }) {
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
      <h1 className="report-title">Suggested interview questions</h1>
      <p className="lede">Ask every candidate the same questions and follow-ups.</p>

      <section className="rsec">
        {guide.topics.length === 0 ? (
          <p className="lede">No suggested questions for this search.</p>
        ) : (
          <ol className="gq-list">
            {guide.topics.map((t) => (
              <li className="gq" key={t.id}>
                <p className="gq-text">{t.question}</p>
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
              </li>
            ))}
          </ol>
        )}
      </section>

      <footer className="report-foot">
        Generated from the board&apos;s and candidates&apos; leadership alignment assessments ({guide.candidateCount} candidate
        {guide.candidateCount === 1 ? "" : "s"}) and worded so they don&apos;t indicate a preferred answer. Use alongside the
        county&apos;s standard interview questions.
      </footer>
    </article>
  );
}
