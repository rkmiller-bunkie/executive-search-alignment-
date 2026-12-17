// Alignment scoring. Pure functions: no database, no React.
// Thresholds follow the planning doc's "Scoring and alignment report" section.

import type { Answers, Area, Pair, QuestionSetup, Reflection } from "@/lib/questions";

export type Level = "aligned" | "explore" | "significant";

export const THRESHOLDS = {
  // Board disagreement (trustees vs each other)
  pairSpread: 3, // scale points apart on a tradeoff
  areaSpread: 20, // points apart on a priority area
  sliderSpread: 4, // slider positions apart
  // Candidate vs board average
  pairExplore: 1, // gap > 1.0 is worth exploring
  pairSignificant: 2, // gap > 2.0 is significant
  areaExplore: 10, // gap >= 10 points
  areaSignificant: 20,
  sliderExplore: 2, // gap >= 2 positions
  sliderSignificant: 4,
};

export type Respondent = { label: string; answers: Answers };

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Board alignment
// ---------------------------------------------------------------------------

export type BoardPair = {
  pair: Pair;
  index: number;
  values: number[];
  counts: Record<"-2" | "-1" | "1" | "2", number>;
  avg: number;
  spread: number;
  disagreement: boolean;
};

export type BoardArea = { area: Area; values: number[]; avg: number; min: number; max: number; disagreement: boolean };

export type BoardReport = {
  respondents: number;
  pairs: BoardPair[];
  areas: BoardArea[];
  slider: null | { left: string; right: string; values: number[]; avg: number; min: number; max: number; disagreement: boolean; explanations: { label: string; text: string }[] };
  reflections: { reflection: Reflection; answers: { label: string; text: string }[] }[];
  disagreements: { kind: "pair" | "area" | "slider"; title: string; detail: string }[];
};

export function scoreBoard(setup: QuestionSetup, board: Respondent[]): BoardReport {
  const pairs: BoardPair[] = setup.pairs.map((pair, index) => {
    const values = board.map((r) => r.answers.pairs[pair.id]).filter((v): v is number => typeof v === "number");
    const counts = { "-2": 0, "-1": 0, "1": 0, "2": 0 } as BoardPair["counts"];
    for (const v of values) counts[String(v) as keyof typeof counts] += 1;
    const spread = values.length ? Math.max(...values) - Math.min(...values) : 0;
    return { pair, index, values, counts, avg: round1(avg(values)), spread, disagreement: spread >= THRESHOLDS.pairSpread };
  });

  const areas: BoardArea[] = setup.areas.map((area) => {
    const values = board.map((r) => r.answers.points[area.id] ?? 0);
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    return { area, values, avg: round1(avg(values)), min, max, disagreement: max - min >= THRESHOLDS.areaSpread };
  });

  let slider: BoardReport["slider"] = null;
  if (setup.slider) {
    const withSlider = board.filter((r) => r.answers.slider);
    const values = withSlider.map((r) => r.answers.slider!.value);
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    slider = {
      left: setup.slider.left,
      right: setup.slider.right,
      values,
      avg: round1(avg(values)),
      min,
      max,
      disagreement: max - min >= THRESHOLDS.sliderSpread,
      explanations: withSlider.map((r) => ({ label: r.label, text: r.answers.slider!.explanation })),
    };
  }

  const reflections = setup.reflections.map((reflection) => ({
    reflection,
    answers: board.map((r) => ({ label: r.label, text: r.answers.reflections[reflection.id] ?? "" })).filter((a) => a.text),
  }));

  const disagreements: BoardReport["disagreements"] = [];
  for (const p of pairs.filter((x) => x.disagreement)) {
    const leanA = p.values.filter((v) => v < 0).length;
    const leanB = p.values.filter((v) => v > 0).length;
    disagreements.push({
      kind: "pair",
      title: `${p.index + 1}. ${p.pair.domain}`,
      detail: `Trustee answers were ${p.spread} scale points apart: ${leanA} lean toward "${p.pair.a}" and ${leanB} toward "${p.pair.b}."`,
    });
  }
  for (const a of areas.filter((x) => x.disagreement)) {
    disagreements.push({ kind: "area", title: a.area.label, detail: `Trustees gave this area between ${a.min} and ${a.max} points.` });
  }
  if (slider?.disagreement) {
    disagreements.push({
      kind: "slider",
      title: "Time balance",
      detail: `Trustees placed the slider between ${slider.min * 10}% and ${slider.max * 10}% ${slider.right.toLowerCase()} time.`,
    });
  }

  return { respondents: board.length, pairs, areas, slider, reflections, disagreements };
}

// ---------------------------------------------------------------------------
// Candidate alignment
// ---------------------------------------------------------------------------

export type CandidatePair = BoardPair & { candidate: number; gap: number; level: Level };
export type CandidateArea = { area: Area; boardAvg: number; candidate: number; gap: number; level: Level };

export type CandidateReport = {
  board: BoardReport;
  pairs: CandidatePair[];
  domains: { domain: string; items: CandidatePair[]; largestGap: number }[];
  areas: CandidateArea[];
  slider: null | { left: string; right: string; boardAvg: number; boardMin: number; boardMax: number; candidate: number; gap: number; level: Level; explanation: string };
  counts: Record<Level, number>;
  finding: string;
  questions: { text: string; source: string }[];
  reflections: { reflection: Reflection; text: string }[];
};

function pairLevel(gap: number): Level {
  if (gap > THRESHOLDS.pairSignificant) return "significant";
  if (gap > THRESHOLDS.pairExplore) return "explore";
  return "aligned";
}
function areaLevel(gap: number): Level {
  if (gap >= THRESHOLDS.areaSignificant) return "significant";
  if (gap >= THRESHOLDS.areaExplore) return "explore";
  return "aligned";
}
function sliderLevel(gap: number): Level {
  if (gap >= THRESHOLDS.sliderSignificant) return "significant";
  if (gap >= THRESHOLDS.sliderExplore) return "explore";
  return "aligned";
}

export function scoreCandidate(setup: QuestionSetup, board: Respondent[], candidate: Answers): CandidateReport {
  const b = scoreBoard(setup, board);

  const pairs: CandidatePair[] = b.pairs.map((p) => {
    const c = candidate.pairs[p.pair.id] ?? 0;
    const gap = round1(Math.abs(p.avg - c));
    return { ...p, candidate: c, gap, level: pairLevel(gap) };
  });

  const domainNames = [...new Set(pairs.map((p) => p.pair.domain))];
  const domains = domainNames.map((domain) => {
    const items = pairs.filter((p) => p.pair.domain === domain);
    return { domain, items, largestGap: Math.max(...items.map((i) => i.gap)) };
  });

  const areas: CandidateArea[] = b.areas.map((a) => {
    const c = candidate.points[a.area.id] ?? 0;
    const gap = round1(Math.abs(a.avg - c));
    return { area: a.area, boardAvg: a.avg, candidate: c, gap, level: areaLevel(gap) };
  });

  let slider: CandidateReport["slider"] = null;
  if (b.slider && candidate.slider) {
    const gap = round1(Math.abs(b.slider.avg - candidate.slider.value));
    slider = {
      left: b.slider.left,
      right: b.slider.right,
      boardAvg: b.slider.avg,
      boardMin: b.slider.min,
      boardMax: b.slider.max,
      candidate: candidate.slider.value,
      gap,
      level: sliderLevel(gap),
      explanation: candidate.slider.explanation,
    };
  }

  const counts: Record<Level, number> = { aligned: 0, explore: 0, significant: 0 };
  for (const p of pairs) counts[p.level] += 1;

  const sig = pairs.filter((p) => p.level === "significant");
  let finding = `The candidate matches the board on ${counts.aligned} of ${pairs.length} tradeoffs.`;
  if (sig.length) {
    finding += ` Significant ${sig.length === 1 ? "gap" : "gaps"}: ${sig.map((p) => `${p.pair.domain} (item ${p.index + 1})`).join(", ")}.`;
  } else if (counts.explore) {
    finding += ` No significant gaps; ${counts.explore} ${counts.explore === 1 ? "item is" : "items are"} worth exploring.`;
  } else {
    finding += " No significant gaps.";
  }

  // Interview questions from the largest gaps, ordered by relative size.
  const candidates: { weight: number; text: string; source: string }[] = [];
  for (const p of pairs.filter((x) => x.level !== "aligned")) {
    const boardSide = p.avg < 0 ? p.pair.a : p.avg > 0 ? p.pair.b : null;
    const candSide = p.candidate < 0 ? p.pair.a : p.pair.b;
    const otherSide = p.candidate < 0 ? p.pair.b : p.pair.a;
    let text: string;
    if (!boardSide) {
      text = `Our board is divided between "${lower(p.pair.a)}" and "${lower(p.pair.b)}." You lean toward "${lower(candSide)}." How would you work with a board that sees this differently?`;
    } else if (boardSide !== candSide) {
      text = `Our board leans toward "${lower(boardSide)}," while you lean toward "${lower(candSide)}." Tell us about a time you led in the way our board describes, and how you would approach this in our district.`;
    } else if (Math.abs(p.candidate) > Math.abs(p.avg)) {
      text = `You lean strongly toward "${lower(candSide)}," while our board leans only slightly that way. How would you balance that with "${lower(otherSide)}"?`;
    } else {
      text = `Our board feels strongly about "${lower(boardSide)}," while you lean only slightly that way. How would you make sure it gets the emphasis our board expects?`;
    }
    candidates.push({ weight: p.gap / 4, text, source: `Tradeoff ${p.index + 1} (${p.pair.domain}), gap ${p.gap.toFixed(1)}` });
  }
  for (const a of areas.filter((x) => x.level !== "aligned")) {
    const text =
      a.candidate < a.boardAvg
        ? `You put ${a.candidate} points on ${lower(a.area.label)}, while our board averaged ${Math.round(a.boardAvg)}. How would you make sure this area gets the attention our board expects?`
        : `You put ${a.candidate} points on ${lower(a.area.label)}, while our board averaged ${Math.round(a.boardAvg)}. Why does this area matter so much in how you lead, and how would that show up here?`;
    candidates.push({ weight: a.gap / 40, text, source: `Priority points, ${a.area.label}, gap ${Math.round(a.gap)}` });
  }
  if (slider && slider.level !== "aligned") {
    const c = slider.candidate * 10;
    const bAvg = Math.round(slider.boardAvg * 10);
    candidates.push({
      weight: slider.gap / 10,
      text: `You expect about ${c}% of your time on the ${lower(slider.right)} side, while our board expects about ${bAvg}%. Describe a typical week for you in this role.`,
      source: `Time balance, gap ${slider.gap.toFixed(1)}`,
    });
  }
  const questions = candidates
    .sort((x, y) => y.weight - x.weight)
    .slice(0, 6)
    .map(({ text, source }) => ({ text, source }));

  const reflections = setup.reflections.map((reflection) => ({ reflection, text: candidate.reflections[reflection.id] ?? "" }));

  return { board: b, pairs, domains, areas, slider, counts, finding, questions, reflections };
}

function lower(s: string): string {
  // Lowercase the first letter unless the word looks like an acronym (e.g. "HR").
  if (s.length > 1 && s[1] === s[1].toUpperCase() && /[A-Z]/.test(s[1])) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Stable, non-identifying labels for trustees: Trustee A, B, C... */
export function trusteeLabels<T extends { id: string }>(rows: T[]): Map<string, string> {
  const sorted = [...rows].sort((a, b) => a.id.localeCompare(b.id));
  const map = new Map<string, string>();
  sorted.forEach((r, i) => map.set(r.id, `Trustee ${i < 26 ? String.fromCharCode(65 + i) : i + 1}`));
  return map;
}
