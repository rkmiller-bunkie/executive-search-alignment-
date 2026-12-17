// Shared interview guide: one set of questions for every candidate in a search.
// Pure functions: no database, no React.
//
// Topics are chosen from the board's priorities and from where the candidates
// as a group differ from the board or from each other. Questions are worded
// neutrally so they don't reveal which answer the board prefers, and every
// candidate gets the same questions and the same follow-ups.

import type { Answers, QuestionSetup } from "@/lib/questions";
import { scoreBoard, type CandidateReport, type Respondent } from "@/lib/scoring";

export type GuideTopic = {
  id: string;
  kind: "pair" | "area" | "slider";
  refId: string; // pair id, area id, or "slider"
  title: string;
  question: string;
  probes: string[];
  /** Facilitator-only: why this topic was chosen. Never printed. */
  why: string;
};

export type InterviewGuide = {
  version: 1;
  generatedAt: string;
  candidateCount: number;
  topics: GuideTopic[];
  standardQuestions: string[];
};

export const GUIDE_LIMITS = { topicsDefault: 6, topicsMax: 12, standardMax: 25, textMax: 600 };

// Neutral questions for the standard tradeoffs. Custom tradeoffs use a template.
const PAIR_QUESTIONS: Record<string, { q: string; probes: string[] }> = {
  p1: {
    q: "How do you divide your instructional leadership time between working directly with teachers in classrooms and building systems and teacher leaders? Give an example from your own experience.",
    probes: ["What did that look like in a typical week?", "How would you approach this in a district our size?"],
  },
  p2: {
    q: "Tell us how you have improved student outcomes. What role did data and accountability play, and what role did culture, relationships and whole-child supports play?",
    probes: ["What result are you most proud of?", "What would you look at first here?"],
  },
  p3: {
    q: "Walk us through how you have managed a district or school budget. Which parts did you handle yourself, and which did you rely on business staff or county support for?",
    probes: ["How would you approach the budget and LCAP in your first year here?", "Tell us about a budget problem you caught early."],
  },
  p4: {
    q: "Describe a time you had to decide between protecting reserves and investing in a new program or position. How did you decide?",
    probes: ["What information did you need before deciding?", "How did you explain the decision to staff and the community?"],
  },
  p5: {
    q: "How do you keep a school board informed? Describe how often you communicate, how much detail you share, and how you decide.",
    probes: ["How do you adjust when trustees want different levels of detail?", "What do you never want a trustee to be surprised by?"],
  },
  p6: {
    q: "When a decision goes to the board, how do you decide whether to bring a single recommendation or a set of options? Give an example.",
    probes: ["How did the board respond?", "What would you do if the board was divided?"],
  },
  p7: {
    q: "How do you divide your time between being visible in the community and working inside the district with staff and students?",
    probes: ["Which community relationships would you build first here?", "How do you protect time for internal work?"],
  },
  p8: {
    q: "How do you communicate with families and the community? Describe the channels you use and how you decide what to share.",
    probes: ["Tell us about a time communication went poorly and what you changed.", "How do you handle social media?"],
  },
  p9: {
    q: "Tell us about a time you had to address a staff performance problem. How did you balance clear expectations with morale and retention?",
    probes: ["What was the outcome?", "What would you do differently?"],
  },
  p10: {
    q: "Describe your approach to working with bargaining units. How do you build partnership while protecting the district's finances?",
    probes: ["Tell us about a difficult negotiation and how it ended.", "How do you keep the board informed during negotiations?"],
  },
  p11: {
    q: "Tell us about a change you led. How did you decide how quickly to move, and how did you build trust along the way?",
    probes: ["What would you change first in a new district, and what would wait?", "How do you know when people are ready?"],
  },
  p12: {
    q: "Describe a time you either brought in an idea or program from outside or strengthened something already working. How did you decide which was right?",
    probes: ["How did you learn what was already working?", "What did you leave alone, and why?"],
  },
  p13: {
    q: "Walk us through a significant decision you made. How did you balance deciding quickly with gathering input?",
    probes: ["Who did you consult?", "Looking back, would you change the timing?"],
  },
  p14: {
    q: "How do you decide what to delegate and what to stay close to? Give an example of each.",
    probes: ["How do you follow up on delegated work?", "What would you stay close to in your first year here?"],
  },
  p15: {
    q: "Small districts often need leaders to cover supervision, substitutes or transportation. How do you balance pitching in with protecting time for planning and leadership?",
    probes: ["What would you protect on your calendar no matter what?", "Give an example of a week when this balance was hard."],
  },
  p16: {
    q: "How have you built your leadership team? Describe how you balance growing leaders from within with recruiting from outside.",
    probes: ["Tell us about someone you developed.", "How would you approach staffing in a small, rural district?"],
  },
};

// Priority areas that cover the same ground as a tradeoff domain.
const AREA_DOMAIN: Record<string, string> = {
  a1: "Instructional leadership",
  a2: "Fiscal and operations",
  a3: "Board relations",
  a4: "Community engagement",
  a5: "Staff and labor relations",
  a6: "Change orientation",
};

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;
const lower = (s: string) => (s.length > 1 && /[A-Z]/.test(s[1]) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const q = (s: string) => `\u201c${s}\u201d`;

/**
 * Builds a draft guide from the board and every submitted candidate.
 * Scores each possible topic and keeps the strongest few.
 */
export function generateGuide(
  setup: QuestionSetup,
  board: Respondent[],
  candidates: Answers[],
  count = GUIDE_LIMITS.topicsDefault,
): InterviewGuide {
  const b = scoreBoard(setup, board);
  const scored: { score: number; topic: GuideTopic }[] = [];

  for (const p of b.pairs) {
    const values = candidates.map((c) => c.pairs[p.pair.id]).filter((v): v is number => typeof v === "number");
    if (!values.length) continue;
    const strength = Math.abs(p.avg); // 0..2: how strongly the board leans
    const meanGap = avg(values.map((v) => Math.abs(p.avg - v))); // 0..4
    const spread = Math.max(...values) - Math.min(...values); // 0..4: how much candidates differ
    const score = 0.35 * (strength / 2) + 0.4 * (meanGap / 4) + 0.25 * (spread / 4);
    if (meanGap <= 1 && spread < 2 && strength < 1.5) continue; // nothing to learn here
    const bank = PAIR_QUESTIONS[p.pair.id];
    const lean = p.avg < 0 ? p.pair.a : p.avg > 0 ? p.pair.b : null;
    scored.push({
      score,
      topic: {
        id: `t-${p.pair.id}`,
        kind: "pair",
        refId: p.pair.id,
        title: p.pair.domain,
        question:
          bank?.q ??
          `Tell us how you balance "${lower(p.pair.a)}" with "${lower(p.pair.b)}." Give an example from your own experience, and describe how you would approach this in our district.`,
        probes: bank?.probes ?? ["What was the result?", "What would you do differently here?"],
        why: [
          lean ? `Board leans ${strength >= 1.5 ? "strongly " : ""}toward "${lower(lean)}" (average ${p.avg.toFixed(1)}).` : "Board is divided on this item.",
          `Candidates average ${round1(meanGap).toFixed(1)} points from the board`,
          spread >= 2 ? `and differ from each other by up to ${spread}.` : "and answer similarly to each other.",
        ].join(" "),
      },
    });
  }

  for (const a of b.areas) {
    const values = candidates.map((c) => c.points[a.area.id] ?? 0);
    if (!values.length) continue;
    const meanGap = avg(values.map((v) => Math.abs(a.avg - v)));
    const spread = Math.max(...values) - Math.min(...values);
    if (meanGap < 10 && spread < 15) continue;
    const score = 0.25 * Math.min(a.avg / 40, 1) + 0.45 * Math.min(meanGap / 25, 1) + 0.3 * Math.min(spread / 30, 1);
    scored.push({
      score,
      topic: {
        id: `t-${a.area.id}`,
        kind: "area",
        refId: a.area.id,
        title: a.area.label,
        question: `Tell us about your experience with ${lower(a.area.label)}. Give a specific example of a result you're proud of and how you achieved it.`,
        probes: ["What would you prioritize in this area in your first year here?", "Who would you rely on, and how?"],
        why: `Board averaged ${Math.round(a.avg)} points; candidates average ${Math.round(meanGap)} points away and range from ${Math.min(...values)} to ${Math.max(...values)}.`,
      },
    });
  }

  if (b.slider && setup.slider) {
    const values = candidates.map((c) => c.slider?.value).filter((v): v is number => typeof v === "number");
    if (values.length) {
      const meanGap = avg(values.map((v) => Math.abs(b.slider!.avg - v)));
      const spread = Math.max(...values) - Math.min(...values);
      if (meanGap >= 2 || spread >= 3) {
        scored.push({
          score: 0.6 * Math.min(meanGap / 5, 1) + 0.4 * Math.min(spread / 6, 1),
          topic: {
            id: "t-slider",
            kind: "slider",
            refId: "slider",
            title: "Time balance",
            question: `This role combines ${lower(setup.slider.left)} and ${lower(setup.slider.right)} responsibilities. Describe a typical week for you in this role and how you would divide your time.`,
            probes: ["What would you hand off, and to whom?", "How would you make sure the other side of the job doesn't slip?"],
            why: `Board expects about ${Math.round(b.slider.avg * 10)}% ${lower(b.slider.right)} time; candidates average ${round1(meanGap).toFixed(1)} positions away and range from ${Math.min(...values) * 10}% to ${Math.max(...values) * 10}%.`,
          },
        });
      }
    }
  }

  // Keep the set varied: one tradeoff per domain, at most two priority areas.
  const limit = Math.max(1, Math.min(count, GUIDE_LIMITS.topicsMax));
  const usedDomains = new Set<string>();
  let areaCount = 0;
  const topics: GuideTopic[] = [];
  for (const { topic } of scored.sort((x, y) => y.score - x.score)) {
    if (topics.length >= limit) break;
    if (topic.kind === "pair") {
      if (usedDomains.has(topic.title)) continue;
      usedDomains.add(topic.title);
    }
    if (topic.kind === "area") {
      const domain = AREA_DOMAIN[topic.refId];
      if (areaCount >= 2 || (domain && usedDomains.has(domain))) continue;
      if (domain) usedDomains.add(domain);
      areaCount += 1;
    }
    topics.push(topic);
  }

  return { version: 1, generatedAt: new Date().toISOString(), candidateCount: candidates.length, topics, standardQuestions: [] };
}

/** Checks an edited guide from the browser before it is saved. */
export function validateGuide(input: unknown): { ok: true; guide: InterviewGuide } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "The interview guide is missing." };
  const g = input as Partial<InterviewGuide>;
  const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, GUIDE_LIMITS.textMax) : "");
  if (!Array.isArray(g.topics) || !Array.isArray(g.standardQuestions)) return { ok: false, error: "The interview guide is incomplete." };
  if (g.topics.length > GUIDE_LIMITS.topicsMax) return { ok: false, error: `Use no more than ${GUIDE_LIMITS.topicsMax} alignment questions.` };
  const seen = new Set<string>();
  const topics: GuideTopic[] = [];
  for (const t of g.topics) {
    const topic: GuideTopic = {
      id: text(t?.id),
      kind: t?.kind === "area" || t?.kind === "slider" ? t.kind : "pair",
      refId: text(t?.refId),
      title: text(t?.title),
      question: text(t?.question),
      probes: Array.isArray(t?.probes) ? t.probes.map(text).filter(Boolean).slice(0, 4) : [],
      why: text(t?.why),
    };
    if (!topic.id || seen.has(topic.id) || !topic.question) return { ok: false, error: "Every alignment question needs text." };
    seen.add(topic.id);
    topics.push(topic);
  }
  const standardQuestions = g.standardQuestions.map(text).filter(Boolean);
  if (standardQuestions.length > GUIDE_LIMITS.standardMax) return { ok: false, error: `Use no more than ${GUIDE_LIMITS.standardMax} standard questions.` };
  if (!topics.length && !standardQuestions.length) return { ok: false, error: "The guide needs at least one question." };
  return {
    ok: true,
    guide: {
      version: 1,
      generatedAt: typeof g.generatedAt === "string" ? g.generatedAt : new Date().toISOString(),
      candidateCount: Number(g.candidateCount) || 0,
      topics,
      standardQuestions,
    },
  };
}

// ---------------------------------------------------------------------------
// Candidate report helpers
// ---------------------------------------------------------------------------

export type AlignmentSummary = {
  strongest: string[];
  differences: string[];
};

/** Plain-language recap for the printed candidate report. Strengths first. */
export function summarizeAlignment(r: CandidateReport, max = 4): AlignmentSummary {
  const sideText = (v: number, a: string, b: string) => (v < 0 ? a : b);
  const strongest = r.pairs
    .filter((p) => p.level === "aligned" && Math.abs(p.avg) >= 1 && Math.sign(p.candidate) === Math.sign(p.avg))
    .sort((x, y) => Math.abs(y.avg) - Math.abs(x.avg) || x.gap - y.gap)
    .slice(0, max)
    .map((p) => {
      const strong = Math.abs(p.avg) >= 1.5 && Math.abs(p.candidate) === 2;
      return `Both lean ${strong ? "strongly " : ""}toward ${q(sideText(p.avg, p.pair.a, p.pair.b))}.`;
    });

  const differences = r.pairs
    .filter((p) => p.level !== "aligned")
    .sort((x, y) => y.gap - x.gap)
    .slice(0, max)
    .map((p) => {
      const boardSide = p.avg === 0 ? null : sideText(p.avg, p.pair.a, p.pair.b);
      const candSide = sideText(p.candidate, p.pair.a, p.pair.b);
      if (!boardSide) return `The board is divided on ${lower(p.pair.domain)}; the candidate leans toward ${q(candSide)}.`;
      if (boardSide === candSide) {
        return Math.abs(p.candidate) > Math.abs(p.avg)
          ? `Both lean toward ${q(candSide)}, the candidate much more strongly than the board.`
          : `Both lean toward ${q(candSide)}, the board much more strongly than the candidate.`;
      }
      return `The board leans toward ${q(boardSide)}; the candidate leans toward ${q(candSide)}.`;
    });

  return { strongest, differences };
}

export type ListeningNote = { topicIndex: number; question: string; note: string };

/** Facilitator-only: which shared questions touch this candidate's largest differences. */
export function listeningNotes(guide: InterviewGuide, r: CandidateReport): ListeningNote[] {
  const notes: ListeningNote[] = [];
  guide.topics.forEach((t, i) => {
    if (t.kind === "pair") {
      const p = r.pairs.find((x) => x.pair.id === t.refId);
      if (!p || p.level === "aligned") return;
      const boardSide = p.avg < 0 ? p.pair.a : p.avg > 0 ? p.pair.b : null;
      const candSide = p.candidate < 0 ? p.pair.a : p.pair.b;
      notes.push({
        topicIndex: i,
        question: t.question,
        note: boardSide
          ? boardSide === candSide
            ? `Same direction as the board, different strength (gap ${p.gap.toFixed(1)}): leans toward ${q(candSide)}.`
            : `Board leans toward ${q(boardSide)}; this candidate leans toward ${q(candSide)} (gap ${p.gap.toFixed(1)}).`
          : `Board is divided; this candidate leans toward ${q(candSide)}.`,
      });
    } else if (t.kind === "area") {
      const a = r.areas.find((x) => x.area.id === t.refId);
      if (!a || a.level === "aligned") return;
      notes.push({
        topicIndex: i,
        question: t.question,
        note: `Gave this area ${a.candidate} points; the board averaged ${Math.round(a.boardAvg)}.`,
      });
    } else if (t.kind === "slider" && r.slider && r.slider.level !== "aligned") {
      notes.push({
        topicIndex: i,
        question: t.question,
        note: `Expects about ${r.slider.candidate * 10}% ${lower(r.slider.right)} time; the board expects about ${Math.round(r.slider.boardAvg * 10)}%.`,
      });
    }
  });
  return notes;
}
