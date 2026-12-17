// Shared pieces of the alignment reports. Server-rendered; no browser code
// except the print button.

import Image from "next/image";
import type { BoardPair, Level } from "@/lib/scoring";
import { PrintButton } from "./PrintButton";

export const LEVEL_LABEL: Record<Level, string> = {
  aligned: "Aligned",
  explore: "Worth exploring",
  significant: "Significant gap",
};

const pos = (v: number) => ((v + 2) / 4) * 100;

export function ReportHeader({
  title,
  meta,
  frozenOn,
  backHref,
}: {
  title: string;
  meta: string;
  frozenOn: string | null;
  backHref: string;
}) {
  return (
    <>
      <div className="no-print report-tools">
        <a href={backHref}>← Back to search</a>
        <PrintButton />
      </div>
      <div className="report-top">
        <div className="logo">
          <Image src="/scoe-logo.jpg" alt="Shasta County Office of Education" width={964} height={338} />
        </div>
        <span className="conf">Confidential: facilitator and board use only</span>
      </div>
      <p className="report-meta">{meta}</p>
      <h1 className="report-title">{title}</h1>
      {frozenOn ? (
        <p className="pill ok" style={{ display: "inline-block" }}>Frozen {frozenOn}: this report no longer changes</p>
      ) : (
        <p className="pill" style={{ display: "inline-block" }}>Live: updates until the search is closed</p>
      )}
    </>
  );
}

/** One tradeoff on a -2..+2 line: trustee dots with counts, board average, optional candidate. */
export function TradeoffScale({ p, candidate, level }: { p: BoardPair; candidate?: number; level?: Level }) {
  const cells = (["-2", "-1", "1", "2"] as const).filter((k) => p.counts[k] > 0);
  const l = candidate !== undefined ? Math.min(pos(p.avg), pos(candidate)) : 0;
  const w = candidate !== undefined ? Math.abs(pos(p.avg) - pos(candidate)) : 0;
  return (
    <div className="scale" aria-label={`Board average ${p.avg.toFixed(1)}${candidate !== undefined ? `, candidate ${candidate}` : ""}`}>
      {candidate !== undefined && level && level !== "aligned" && (
        <span className={`gl ${level}`} style={{ left: `${l}%`, width: `${w}%` }} />
      )}
      {cells.map((k) => (
        <span key={k}>
          <span className="dot" style={{ left: `${pos(Number(k))}%` }} />
          {p.counts[k] > 1 && (
            <span className="cnt" style={{ left: `${pos(Number(k))}%` }}>
              {p.counts[k]}
            </span>
          )}
        </span>
      ))}
      <span className="avg" style={{ left: `${pos(p.avg)}%` }} />
      {candidate !== undefined && <span className="cd" style={{ left: `${pos(candidate)}%` }} />}
    </div>
  );
}

export function Legend({ withCandidate }: { withCandidate: boolean }) {
  return (
    <div className="legend">
      <span>
        <i className="mb" />
        Trustee answer (number = how many trustees chose it)
      </span>
      <span>
        <i className="ma" />
        Board average
      </span>
      {withCandidate && (
        <span>
          <i className="mc" />
          Candidate
        </span>
      )}
    </div>
  );
}

export function ReportFooter({ responded, invited }: { responded: number; invited: number }) {
  return (
    <footer className="report-foot">
      Based on {responded} of {invited} trustees. Prepared by the Shasta County Office of Education search facilitator. This
      report supports conversation and is not a score, ranking or screening tool.
    </footer>
  );
}
