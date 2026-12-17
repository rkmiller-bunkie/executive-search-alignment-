// The question bank and the per-search question setup.
// Shared by server and browser code, so it must not import server-only modules.

export type PositionType = "superintendent_principal" | "superintendent" | "principal" | "other";

export type Pair = { id: string; domain: string; a: string; b: string; custom?: boolean };
export type Area = { id: string; label: string };
export type Slider = { left: string; right: string; questionBoard: string; questionCandidate: string };
export type Reflection = { id: string; board: string; candidate: string; custom?: boolean };

/** Saved on each search. Once links go out it is never changed. */
export type QuestionSetup = {
  version: 1;
  pairs: Pair[];
  areas: Area[];
  slider: Slider | null;
  reflections: Reflection[];
};

export const PAIR_BANK: Pair[] = [
  { id: "p1", domain: "Instructional leadership", a: "Spends significant time in classrooms observing and coaching teachers", b: "Builds systems and teacher leaders who carry instructional improvement" },
  { id: "p2", domain: "Instructional leadership", a: "Drives achievement through data, goals and accountability", b: "Drives engagement through culture, relationships and whole-child supports" },
  { id: "p3", domain: "Fiscal and operations", a: "Personally manages budget detail, compliance and reporting", b: "Sets fiscal direction and relies on business staff and county support for detail" },
  { id: "p4", domain: "Fiscal and operations", a: "Protects reserves and spends conservatively", b: "Invests strategically in new programs and positions" },
  { id: "p5", domain: "Board relations", a: "Keeps the board informed with frequent, detailed updates", b: "Shares key information and trusts the board to focus on policy" },
  { id: "p6", domain: "Board relations", a: "Brings a clear recommendation to the board", b: "Presents options and builds board consensus" },
  { id: "p7", domain: "Community engagement", a: "Highly visible in the community: events, games, local organizations", b: "Focused on internal operations, staff and students" },
  { id: "p8", domain: "Community engagement", a: "Actively shapes the district's public story through newsletters and social media", b: "Communicates mainly through formal channels such as board meetings and notices" },
  { id: "p9", domain: "Staff and labor relations", a: "Sets clear performance expectations and addresses problems directly", b: "Prioritizes morale, relationships and staff retention" },
  { id: "p10", domain: "Staff and labor relations", a: "Works in close partnership with bargaining units", b: "Holds firm boundaries in negotiations to protect district finances" },
  { id: "p11", domain: "Change orientation", a: "Moves quickly on needed change", b: "Builds trust and stability before making change" },
  { id: "p12", domain: "Change orientation", a: "Brings in proven ideas and programs from outside", b: "Strengthens and refines what already works here" },
  { id: "p13", domain: "Decision-making", a: "Decides quickly with the information available", b: "Gathers wide input before deciding" },
  { id: "p14", domain: "Decision-making", a: "Delegates and empowers others", b: "Stays close to the details" },
  { id: "p15", domain: "Small-district realities", a: "Pitches in wherever needed: supervision, sub coverage, transportation", b: "Protects time for planning and leadership work" },
  { id: "p16", domain: "Small-district realities", a: "Grows leaders from within existing staff", b: "Recruits new talent from outside the district" },
];

export const AREA_BANK: Area[] = [
  { id: "a1", label: "Instructional leadership and student achievement" },
  { id: "a2", label: "Fiscal management and operations" },
  { id: "a3", label: "Board relations and governance" },
  { id: "a4", label: "Community and family engagement" },
  { id: "a5", label: "Staff culture, HR and labor relations" },
  { id: "a6", label: "Leading change and improvement" },
  { id: "a7", label: "Student wellness, safety and climate" },
  { id: "a8", label: "Facilities, transportation and compliance" },
];

export const REFLECTION_BANK: Reflection[] = [
  { id: "r1", board: "What is the biggest challenge our next leader will face in the first year?", candidate: "What is the biggest challenge you have led an organization through, and what did you do first?" },
  { id: "r2", board: "What should our next leader continue from current leadership, and what should change?", candidate: "When you enter a new organization, how do you decide what to keep and what to change?" },
  { id: "r3", board: "Three years from now, what would tell you this hire was a success?", candidate: "Which areas of leadership do you rely on others to support, and how do you build that support?" },
];

const SUP_PRIN_SLIDER: Slider = {
  left: "Principal",
  right: "Superintendent",
  questionBoard:
    "The Superintendent/Principal position is often described as two 100% positions. People in this role usually have to favor one side of the job over the other. Use the scale to show where you believe the majority of our next leader's time should be spent, then explain why.",
  questionCandidate:
    "The Superintendent/Principal position is often described as two 100% positions. People in this role usually have to favor one side of the job over the other. Use the scale to show where you believe the majority of your time would be spent, then explain why.",
};

const PRINCIPAL_SLIDER: Slider = {
  left: "Instructional leader",
  right: "Site manager",
  questionBoard:
    "Principals balance instructional leadership with running the site: discipline, facilities, schedules and compliance. Use the scale to show where you believe the majority of our next principal's time should be spent, then explain why.",
  questionCandidate:
    "Principals balance instructional leadership with running the site: discipline, facilities, schedules and compliance. Use the scale to show where you believe the majority of your time would be spent, then explain why.",
};

export const DEFAULT_SLIDER = SUP_PRIN_SLIDER;

export const POSITION_PRESETS: Record<PositionType, { note: string; offPairs: string[]; offAreas: string[]; slider: Slider | null }> = {
  superintendent_principal: {
    note: "All questions on, including the Superintendent/Principal time slider.",
    offPairs: [],
    offAreas: [],
    slider: SUP_PRIN_SLIDER,
  },
  superintendent: {
    note: "The time slider is off because the role has no principal duties.",
    offPairs: [],
    offAreas: [],
    slider: null,
  },
  principal: {
    note: "Board relations and bargaining items are off. The slider is reworded for a principal's two main roles.",
    offPairs: ["p5", "p6", "p10"],
    offAreas: ["a3"],
    slider: PRINCIPAL_SLIDER,
  },
  other: {
    note: "All tradeoffs on and the slider off. Adjust for the role's actual duties.",
    offPairs: [],
    offAreas: [],
    slider: null,
  },
};

export function presetSetup(position: PositionType): QuestionSetup {
  const p = POSITION_PRESETS[position];
  return {
    version: 1,
    pairs: PAIR_BANK.filter((x) => !p.offPairs.includes(x.id)),
    areas: AREA_BANK.filter((x) => !p.offAreas.includes(x.id)),
    slider: p.slider ? { ...p.slider } : null,
    reflections: REFLECTION_BANK.map((r) => ({ ...r })),
  };
}

export const LIMITS = {
  pairsMin: 4,
  pairsMax: 30,
  areasMin: 3,
  areaPointsMax: 40,
  reflectionsMax: 6,
  textMax: 400,
};

/** Checks a setup sent from the browser before it is saved. Returns a clean copy or an error. */
export function validateSetup(input: unknown): { ok: true; setup: QuestionSetup } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "The question setup is missing." };
  const s = input as Partial<QuestionSetup>;
  const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, LIMITS.textMax) : "");

  if (!Array.isArray(s.pairs)) return { ok: false, error: "The tradeoff list is missing." };
  const seen = new Set<string>();
  const pairs: Pair[] = [];
  for (const p of s.pairs) {
    const id = text(p?.id);
    const pair: Pair = { id, domain: text(p?.domain), a: text(p?.a), b: text(p?.b) };
    if (p?.custom) pair.custom = true;
    if (!id || seen.has(id)) return { ok: false, error: "Two tradeoffs share the same ID." };
    if (!pair.domain || !pair.a || !pair.b) return { ok: false, error: "Every tradeoff needs a domain and both statements." };
    seen.add(id);
    pairs.push(pair);
  }
  if (pairs.length < LIMITS.pairsMin) return { ok: false, error: `Keep at least ${LIMITS.pairsMin} tradeoffs.` };
  if (pairs.length > LIMITS.pairsMax) return { ok: false, error: `Use no more than ${LIMITS.pairsMax} tradeoffs.` };

  if (!Array.isArray(s.areas)) return { ok: false, error: "The priority areas are missing." };
  const areas: Area[] = [];
  for (const a of s.areas) {
    const area = { id: text(a?.id), label: text(a?.label) };
    if (!area.id || !area.label || seen.has(area.id)) return { ok: false, error: "Each priority area needs a unique ID and a label." };
    seen.add(area.id);
    areas.push(area);
  }
  if (areas.length > 0 && areas.length < LIMITS.areasMin) {
    return { ok: false, error: `Use at least ${LIMITS.areasMin} priority areas, or turn them all off.` };
  }
  // 100 points must fit under the per-area cap.
  if (areas.length > 0 && areas.length * LIMITS.areaPointsMax < 100) {
    return { ok: false, error: "There aren't enough priority areas to hold 100 points at 40 each." };
  }

  let slider: Slider | null = null;
  if (s.slider) {
    slider = {
      left: text(s.slider.left),
      right: text(s.slider.right),
      questionBoard: text(s.slider.questionBoard),
      questionCandidate: text(s.slider.questionCandidate),
    };
    if (!slider.left || !slider.right || !slider.questionBoard || !slider.questionCandidate) {
      return { ok: false, error: "The time slider needs both end labels and both versions of the question." };
    }
  }

  if (!Array.isArray(s.reflections)) return { ok: false, error: "The reflection prompts are missing." };
  const reflections: Reflection[] = [];
  for (const r of s.reflections) {
    const ref: Reflection = { id: text(r?.id), board: text(r?.board), candidate: text(r?.candidate) };
    if (r?.custom) ref.custom = true;
    if (!ref.id || seen.has(ref.id) || !ref.board || !ref.candidate) {
      return { ok: false, error: "Each reflection prompt needs a board version and a candidate version." };
    }
    seen.add(ref.id);
    reflections.push(ref);
  }
  if (reflections.length > LIMITS.reflectionsMax) return { ok: false, error: `Use no more than ${LIMITS.reflectionsMax} reflection prompts.` };

  return { ok: true, setup: { version: 1, pairs, areas, slider, reflections } };
}

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

export const PAIR_VALUES = [-2, -1, 1, 2] as const;

export type Answers = {
  pairs: Record<string, number>; // -2, -1, 1, 2
  points: Record<string, number>; // whole numbers, total 100
  slider: { value: number; explanation: string } | null; // 0 (left) to 10 (right)
  reflections: Record<string, string>;
};

export const ANSWER_TEXT_MAX = 4000;

/** Server-side check of a submitted assessment against the search's setup. */
export function validateAnswers(setup: QuestionSetup, input: unknown): { ok: true; answers: Answers } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "No answers were received." };
  const a = input as Partial<Answers>;

  const pairs: Record<string, number> = {};
  for (const p of setup.pairs) {
    const v = Number(a.pairs?.[p.id]);
    if (!(PAIR_VALUES as readonly number[]).includes(v)) return { ok: false, error: "Please answer every leadership tradeoff." };
    pairs[p.id] = v;
  }

  const points: Record<string, number> = {};
  if (setup.areas.length > 0) {
    let total = 0;
    for (const area of setup.areas) {
      const v = Number(a.points?.[area.id] ?? 0);
      if (!Number.isInteger(v) || v < 0 || v > LIMITS.areaPointsMax) {
        return { ok: false, error: `Each priority area takes a whole number from 0 to ${LIMITS.areaPointsMax}.` };
      }
      points[area.id] = v;
      total += v;
    }
    if (total !== 100) return { ok: false, error: `Priority points must total exactly 100 (now ${total}).` };
  }

  let slider: Answers["slider"] = null;
  if (setup.slider) {
    const v = Number(a.slider?.value);
    const explanation = typeof a.slider?.explanation === "string" ? a.slider.explanation.trim() : "";
    if (!Number.isInteger(v) || v < 0 || v > 10) return { ok: false, error: "Please set the time-balance slider." };
    if (!explanation) return { ok: false, error: "Please explain your time-balance choice." };
    slider = { value: v, explanation: explanation.slice(0, ANSWER_TEXT_MAX) };
  }

  const reflections: Record<string, string> = {};
  for (const r of setup.reflections) {
    const t = typeof a.reflections?.[r.id] === "string" ? a.reflections[r.id].trim() : "";
    if (!t) return { ok: false, error: "Please answer every reflection prompt." };
    reflections[r.id] = t.slice(0, ANSWER_TEXT_MAX);
  }

  return { ok: true, answers: { pairs, points, slider, reflections } };
}
