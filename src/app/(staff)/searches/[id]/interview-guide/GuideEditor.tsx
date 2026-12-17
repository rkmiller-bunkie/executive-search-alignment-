"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GuideTopic, InterviewGuide } from "@/lib/guide";
import { finalizeGuideAction, generateGuideAction, saveGuideAction } from "./actions";

type Props = {
  searchId: string;
  guide: InterviewGuide | null;
  submittedCandidates: number;
  totalCandidates: number;
};

export function GuideEditor({ searchId, guide, submittedCandidates, totalCandidates }: Props) {
  const router = useRouter();
  const [topics, setTopics] = useState<GuideTopic[]>(guide?.topics ?? []);
  const [standard, setStandard] = useState((guide?.standardQuestions ?? []).join("\n"));
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [busy, start] = useTransition();
  const [confirmGen, setConfirmGen] = useState(false);
  const [confirmFinal, setConfirmFinal] = useState(false);

  const current = (): InterviewGuide => ({
    version: 1,
    generatedAt: guide?.generatedAt ?? new Date().toISOString(),
    candidateCount: guide?.candidateCount ?? submittedCandidates,
    topics,
    standardQuestions: standard.split("\n").map((s) => s.trim()).filter(Boolean),
  });

  function run(fn: () => Promise<{ ok?: string; error?: string }>, after?: () => void) {
    setMsg({});
    start(async () => {
      const res = await fn();
      setMsg(res);
      if (res.ok) {
        after?.();
        router.refresh();
      }
    });
  }

  function update(i: number, patch: Partial<GuideTopic>) {
    setTopics((t) => t.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }
  function move(i: number, d: -1 | 1) {
    setTopics((t) => {
      const n = [...t];
      const j = i + d;
      if (j < 0 || j >= n.length) return t;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  const pending = totalCandidates - submittedCandidates;

  return (
    <>
      {msg.error && <p className="notice warn" role="alert">{msg.error}</p>}
      {msg.ok && <p className="notice ok" role="status">{msg.ok}</p>}

      <section className="card">
        <h2>{guide ? "Regenerate from candidate results" : "Generate the guide"}</h2>
        <p className="lede" style={{ marginTop: 0 }}>
          {submittedCandidates} of {totalCandidates} candidates have submitted.{" "}
          {pending > 0
            ? "Generating now uses only the candidates who have submitted. For the fairest set, wait until everyone has."
            : "Everyone has submitted, so the guide will reflect every candidate."}
        </p>
        {guide && confirmGen ? (
          <div className="row-actions">
            <span>Replace the alignment questions below? Your standard questions are kept.</span>
            <button
              type="button"
              className="btn small"
              disabled={busy}
              onClick={() =>
                run(
                  () => generateGuideAction(searchId),
                  () => setConfirmGen(false),
                )
              }
            >
              Regenerate
            </button>
            <button type="button" className="btn ghost small" onClick={() => setConfirmGen(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={guide ? "btn ghost small" : "btn"}
            disabled={busy || submittedCandidates === 0}
            onClick={() => (guide ? setConfirmGen(true) : run(() => generateGuideAction(searchId)))}
          >
            {guide ? "Regenerate questions" : "Generate interview guide"}
          </button>
        )}
      </section>

      {guide && (
        <>
          <section className="card">
            <h2>Part 1: County standard questions</h2>
            <p className="lede" style={{ marginTop: 0 }}>
              Paste the county&apos;s standard interview questions, one per line. They come first in the printed guide. Leave this
              empty if they&apos;re in a separate document.
            </p>
            <textarea
              aria-label="County standard questions, one per line"
              rows={8}
              value={standard}
              onChange={(e) => setStandard(e.target.value)}
              placeholder={"Why are you interested in serving this district?\nTell us about your experience with..."}
            />
          </section>

          <section className="card">
            <h2>Part 2: Leadership alignment questions</h2>
            <p className="lede" style={{ marginTop: 0 }}>
              Generated from where the board feels strongly and where candidates differ. Edit the wording if you like, but keep
              it neutral: avoid hinting at the answer the board prefers.
            </p>
            {topics.length === 0 && <p>No alignment questions. Regenerate, or rely on the standard questions.</p>}
            {topics.map((t, i) => (
              <div className="gtopic" key={t.id}>
                <div className="gtopic-head">
                  <b>
                    {i + 1}. {t.title}
                  </b>
                  <div className="row-actions">
                    <button type="button" className="linklike" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                      ↑
                    </button>
                    <button type="button" className="linklike" onClick={() => move(i, 1)} disabled={i === topics.length - 1} aria-label="Move down">
                      ↓
                    </button>
                    <button type="button" className="linklike danger" onClick={() => setTopics((x) => x.filter((_, j) => j !== i))}>
                      Remove
                    </button>
                  </div>
                </div>
                <p className="why">
                  <span className="pill">Facilitator only</span> {t.why}
                </p>
                <div className="field">
                  <label htmlFor={`q-${t.id}`}>Question</label>
                  <textarea id={`q-${t.id}`} rows={3} value={t.question} onChange={(e) => update(i, { question: e.target.value })} />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor={`p-${t.id}`}>Follow-up prompts (one per line, asked of every candidate)</label>
                  <textarea
                    id={`p-${t.id}`}
                    rows={2}
                    value={t.probes.join("\n")}
                    onChange={(e) => update(i, { probes: e.target.value.split("\n") })}
                  />
                </div>
              </div>
            ))}
          </section>

          <div className="row-actions" style={{ marginBottom: 24 }}>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => run(() => saveGuideAction(searchId, JSON.stringify(current())))}>
              Save draft
            </button>
            {confirmFinal ? (
              <>
                <span>Finalize? Every candidate will be asked exactly these questions.</span>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const saved = await saveGuideAction(searchId, JSON.stringify(current()));
                      if (saved.error) return saved;
                      return finalizeGuideAction(searchId);
                    })
                  }
                >
                  Save and finalize
                </button>
                <button type="button" className="btn ghost small" onClick={() => setConfirmFinal(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="btn" disabled={busy} onClick={() => setConfirmFinal(true)}>
                Finalize guide
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}
