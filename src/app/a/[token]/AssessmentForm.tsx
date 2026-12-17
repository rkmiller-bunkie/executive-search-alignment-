"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { LIMITS, PAIR_VALUES, type Answers, type QuestionSetup } from "@/lib/questions";
import { submitAssessment } from "./actions";

type Props = { token: string; role: "board" | "candidate"; name: string; setup: QuestionSetup };

const VALUE_LABELS = ["Strongly A", "Leans A", "Leans B", "Strongly B"];

export function AssessmentForm({ token, role, name, setup }: Props) {
  const B = role === "board";
  const [pairs, setPairs] = useState<Record<string, number>>({});
  const [points, setPoints] = useState<Record<string, string>>({});
  const [slider, setSlider] = useState(5);
  const [sliderTouched, setSliderTouched] = useState(false);
  const [why, setWhy] = useState("");
  const [refl, setRefl] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [closed, setClosed] = useState(false);
  const [submitting, startSubmit] = useTransition();

  // Section numbers depend on which parts this search uses.
  const parts = useMemo(() => {
    let n = 1;
    return {
      pairs: n++,
      areas: setup.areas.length ? n++ : 0,
      slider: setup.slider ? n++ : 0,
      refl: setup.reflections.length ? n++ : 0,
    };
  }, [setup]);

  const pointValues = setup.areas.map((a) => Math.max(0, Math.min(LIMITS.areaPointsMax, parseInt(points[a.id] || "0", 10) || 0)));
  const total = pointValues.reduce((x, y) => x + y, 0);

  const steps = setup.pairs.length + (setup.areas.length ? 1 : 0) + (setup.slider ? 1 : 0) + setup.reflections.length;
  const done_ =
    setup.pairs.filter((p) => pairs[p.id] !== undefined).length +
    (setup.areas.length && total === 100 ? 1 : 0) +
    (setup.slider && why.trim() ? 1 : 0) +
    setup.reflections.filter((r) => (refl[r.id] ?? "").trim()).length;
  const pct = steps ? Math.round((done_ / steps) * 100) : 0;
  const dirty = done_ > 0 && !done;

  // Warn before leaving with unsaved answers.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  function problems(): string[] {
    const out: string[] = [];
    const missing = setup.pairs.map((p, i) => (pairs[p.id] === undefined ? i + 1 : null)).filter(Boolean);
    if (missing.length) out.push(`answer tradeoff ${missing.length > 1 ? "items" : "item"} ${missing.join(", ")}`);
    if (setup.areas.length && total !== 100) out.push(`make the priority points total exactly 100 (now ${total})`);
    if (setup.slider && !why.trim()) out.push("explain your time-balance choice");
    const r = setup.reflections.map((x, i) => ((refl[x.id] ?? "").trim() ? null : i + 1)).filter(Boolean);
    if (r.length) out.push(`answer reflection ${r.length > 1 ? "prompts" : "prompt"} ${r.join(", ")}`);
    return out;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = problems();
    if (p.length) {
      setError(`Before submitting, please ${p.join("; ")}.`);
      return;
    }
    const answers: Answers = {
      pairs,
      points: Object.fromEntries(setup.areas.map((a, i) => [a.id, pointValues[i]])),
      slider: setup.slider ? { value: slider, explanation: why } : null,
      reflections: Object.fromEntries(setup.reflections.map((r) => [r.id, refl[r.id] ?? ""])),
    };
    setError(null);
    startSubmit(async () => {
      const res = await submitAssessment(token, JSON.stringify(answers));
      if (res.ok) {
        setDone(true);
        window.scrollTo({ top: 0 });
      } else {
        setError(res.error ?? "Something went wrong. Please try again.");
        if (res.closed) setClosed(true);
      }
    });
  }

  if (done) {
    return (
      <div className="assess-wrap" style={{ paddingBlock: 40 }}>
        <div className="thanks">
          <h2>Thank you, {name}.</h2>
          <p>Your assessment has been submitted. There&apos;s nothing more you need to do, and you can close this page.</p>
        </div>
      </div>
    );
  }

  const sPct = slider * 10;

  return (
    <>
      <div className="assess-prog">
        <div className="assess-wrap">
          <span>{pct}% complete</span>
          <div className="track">
            <i style={{ width: `${pct}%` }} />
          </div>
          <span>About 15 to 20 min</span>
        </div>
      </div>

      <form className="assess-wrap" onSubmit={submit} noValidate>
        <section className="assess-sec">
          <h2>Part {parts.pairs}: Leadership tradeoffs</h2>
          <p className="lede">Each pair describes two real strengths. There is no middle option, so lean one way even when both matter.</p>
          <p className="prompt">{B ? "Which side does our district need more from its next leader?" : "Which side better describes how you lead?"}</p>
          {setup.pairs.map((p, i) => (
            <fieldset key={p.id} className="pair">
              <legend className="dom">
                {i + 1}. {p.domain}
              </legend>
              <div className="sides">
                <p>
                  <b>A.</b> {p.a}
                </p>
                <div className="dots">
                  {PAIR_VALUES.map((v, j) => {
                    const id = `${p.id}_${j}`;
                    return (
                      <span key={v}>
                        <input
                          type="radio"
                          name={p.id}
                          id={id}
                          value={v}
                          checked={pairs[p.id] === v}
                          onChange={() => setPairs((x) => ({ ...x, [p.id]: v }))}
                        />
                        <label htmlFor={id} className={j === 0 || j === 3 ? "big" : ""} title={VALUE_LABELS[j]}>
                          <span className="sr">{VALUE_LABELS[j]}</span>
                          <span aria-hidden="true">{j < 2 ? "A" : "B"}</span>
                        </label>
                      </span>
                    );
                  })}
                </div>
                <p className="b">
                  <b>B.</b> {p.b}
                </p>
              </div>
            </fieldset>
          ))}
          <p className="key">Outer circles: strongly · Inner circles: leans</p>
        </section>

        {setup.areas.length > 0 && (
          <section className="assess-sec">
            <h2>Part {parts.areas}: Priority allocation</h2>
            <p className="lede">Distribute exactly 100 points. An area can receive zero, and no area can receive more than {LIMITS.areaPointsMax}.</p>
            <p className="prompt">
              {B ? "How important is each area to our district's success over the next three years?" : "Where are your greatest strengths as a leader?"}
            </p>
            {setup.areas.map((a, i) => (
              <div key={a.id} className="alloc-row">
                <label htmlFor={`pt_${a.id}`}>{a.label}</label>
                <div className="bar">
                  <i style={{ width: `${(pointValues[i] / LIMITS.areaPointsMax) * 100}%` }} />
                </div>
                <input
                  id={`pt_${a.id}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={LIMITS.areaPointsMax}
                  step={1}
                  placeholder="0"
                  value={points[a.id] ?? ""}
                  onChange={(e) => setPoints((x) => ({ ...x, [a.id]: e.target.value }))}
                />
              </div>
            ))}
            <div className={`total ${total === 100 ? "ok" : total > 100 ? "bad" : ""}`} aria-live="polite">
              <span>{total === 100 ? "All 100 points allocated" : total > 100 ? "Too many points" : "Points remaining"}</span>
              <span className="n">{total > 100 ? `${total - 100} over` : 100 - total}</span>
            </div>
          </section>
        )}

        {setup.slider && (
          <section className="assess-sec">
            <h2>Part {parts.slider}: Time balance</h2>
            <p className="prompt">{B ? setup.slider.questionBoard : setup.slider.questionCandidate}</p>
            <div className="slidebox">
              <div className="ends">
                <span>{setup.slider.left}</span>
                <span>{setup.slider.right}</span>
              </div>
              <div className="split" aria-hidden="true">
                <div className="p" style={{ flexBasis: `${100 - sPct}%` }}>
                  {100 - sPct >= 15 ? `${100 - sPct}%` : ""}
                </div>
                <div className="s" style={{ flexBasis: `${sPct}%` }}>
                  {sPct >= 15 ? `${sPct}%` : ""}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={slider}
                aria-label={`Share of time, ${setup.slider.left} to ${setup.slider.right}`}
                aria-valuetext={`${100 - sPct}% ${setup.slider.left}, ${sPct}% ${setup.slider.right}`}
                onChange={(e) => {
                  setSlider(Number(e.target.value));
                  setSliderTouched(true);
                }}
              />
              <div className="ticks">
                <span>All {setup.slider.left.toLowerCase()}</span>
                <span>Even split</span>
                <span>All {setup.slider.right.toLowerCase()}</span>
              </div>
              {!sliderTouched && <p className="hint">The slider starts at an even split. Move it if that isn&apos;t your answer.</p>}
            </div>
            <div className="field" style={{ marginTop: 18 }}>
              <label htmlFor="why">Explain your choice (4 to 6 sentences)</label>
              <textarea id="why" rows={5} value={why} onChange={(e) => setWhy(e.target.value)} />
            </div>
          </section>
        )}

        {setup.reflections.length > 0 && (
          <section className="assess-sec">
            <h2>Part {parts.refl}: Reflection</h2>
            <p className="lede">Three to five sentences for each.</p>
            {setup.reflections.map((r, i) => (
              <div key={r.id} className="field" style={{ marginTop: 18 }}>
                <label htmlFor={`r_${r.id}`}>
                  {i + 1}. {B ? r.board : r.candidate}
                </label>
                <textarea id={`r_${r.id}`} rows={5} value={refl[r.id] ?? ""} onChange={(e) => setRefl((x) => ({ ...x, [r.id]: e.target.value }))} />
              </div>
            ))}
          </section>
        )}

        <div style={{ paddingBlock: "28px 64px" }}>
          {error && (
            <p className="notice warn" role="alert">
              {error}
            </p>
          )}
          <button className="btn block" type="submit" disabled={submitting || closed} style={{ maxWidth: 360 }}>
            {submitting ? "Submitting…" : "Submit assessment"}
          </button>
          <p className="hint" style={{ color: "var(--mute)", fontSize: 14, marginTop: 10 }}>
            You can submit once. Your answers are saved only when you submit, so please finish in one sitting.
          </p>
        </div>
      </form>
    </>
  );
}
