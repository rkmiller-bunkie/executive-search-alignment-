// Board agreement: how united trustees are on each item, and a plain-language
// summary of where they agree and where their views diverge.
// Pure functions that work on a BoardReport, including frozen ones.

import { THRESHOLDS, type BoardArea, type BoardPair, type BoardReport } from "@/lib/scoring";

export type Agreement = "strong" | "general" | "mostly" | "divided";

export const AGREEMENT_LABEL: Record<Agreement, string> = {
  strong: "Strong agreement",
  general: "General agreement",
  mostly: "Mostly agree",
  divided: "Divided",
};

/** How a tradeoff splits: share of trustees leaning A vs B. */
export function pairSides(p: BoardPair) {
  const a = p.values.filter((v) => v < 0).length;
  const b = p.values.filter((v) => v > 0).length;
  return { a, b, n: p.values.length };
}

/**
 * Strong agreement: every trustee on the same side, average leaning hard (|avg| >= 1.5).
 * General agreement: every trustee on the same side.
 * Divided: trustees 3+ scale points apart (the report's disagreement rule), or split close to evenly (40%+ on the minority side).
 * Mostly agree: everything else (a clear majority, small minority).
 */
export function pairAgreement(p: BoardPair): Agreement {
  const { a, b, n } = pairSides(p);
  if (n === 0) return "general";
  if (a === n || b === n) return Math.abs(p.avg) >= 1.5 ? "strong" : "general";
  if (p.spread >= THRESHOLDS.pairSpread || Math.min(a, b) / n >= 0.4) return "divided";
  return "mostly";
}

export function areaAgreement(a: BoardArea): Agreement {
  const range = a.max - a.min;
  if (range >= THRESHOLDS.areaSpread) return "divided";
  if (range < 10) return "strong";
  return "general";
}

export function sliderAgreement(min: number, max: number): Agreement {
  const range = max - min;
  if (range >= THRESHOLDS.sliderSpread) return "divided";
  if (range <= 1) return "strong";
  return "general";
}

const q = (s: string) => `\u201c${s}\u201d`;

export type BoardSummary = {
  agree: string[];
  diverge: string[];
  topPriorities: string[];
  counts: Record<Agreement, number>;
};

/** One-page summary: agreements first, strongest first; then divergences. */
export function summarizeBoard(r: BoardReport, max = 6): BoardSummary {
  const counts: Record<Agreement, number> = { strong: 0, general: 0, mostly: 0, divided: 0 };
  const rated = r.pairs.map((p) => ({ p, level: pairAgreement(p) }));
  for (const x of rated) counts[x.level] += 1;

  const rank: Record<Agreement, number> = { strong: 0, general: 1, mostly: 2, divided: 3 };
  const agree = rated
    .filter((x) => x.level !== "divided")
    .sort((x, y) => rank[x.level] - rank[y.level] || Math.abs(y.p.avg) - Math.abs(x.p.avg))
    .slice(0, max)
    .map(({ p, level }) => {
      const side = p.avg < 0 ? p.pair.a : p.pair.b;
      const { a, b, n } = pairSides(p);
      if (level === "strong") return `All trustees lean strongly toward ${q(side)}.`;
      if (level === "general") return `All trustees lean toward ${q(side)}.`;
      return `Most trustees (${Math.max(a, b)} of ${n}) lean toward ${q(side)}.`;
    });

  const diverge: string[] = rated
    .filter((x) => x.level === "divided")
    .sort((x, y) => y.p.spread - x.p.spread)
    .map(({ p }) => {
      const { a, b } = pairSides(p);
      return `${p.pair.domain}: ${a} ${a === 1 ? "leans" : "lean"} toward ${q(p.pair.a)} and ${b} toward ${q(p.pair.b)}.`;
    });
  for (const ar of r.areas.filter((x) => areaAgreement(x) === "divided")) {
    diverge.push(`${ar.area.label}: trustees gave it anywhere from ${ar.min} to ${ar.max} priority points.`);
  }
  if (r.slider && sliderAgreement(r.slider.min, r.slider.max) === "divided") {
    diverge.push(
      `Time balance: trustees placed it from ${r.slider.min * 10}% to ${r.slider.max * 10}% ${r.slider.right.toLowerCase()} time.`,
    );
  }

  const topPriorities = [...r.areas]
    .sort((x, y) => y.avg - x.avg)
    .slice(0, 3)
    .map((a) => `${a.area.label} (${Math.round(a.avg)} points on average)`);

  return { agree, diverge: diverge.slice(0, max), topPriorities, counts };
}
