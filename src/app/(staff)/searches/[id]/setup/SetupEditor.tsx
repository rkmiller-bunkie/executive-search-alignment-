"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AREA_BANK,
  DEFAULT_SLIDER,
  LIMITS,
  PAIR_BANK,
  POSITION_PRESETS,
  REFLECTION_BANK,
  presetSetup,
  type Pair,
  type PositionType,
  type QuestionSetup,
  type Reflection,
  type Slider,
} from "@/lib/questions";
import { saveSetup } from "./actions";

type Props = { searchId: string; positionType: PositionType; initial: QuestionSetup };

function newId(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function SetupEditor({ searchId, positionType, initial }: Props) {
  const router = useRouter();
  const [preset, setPreset] = useState<PositionType>(positionType);
  const [customPairs, setCustomPairs] = useState<Pair[]>(initial.pairs.filter((p) => p.custom));
  const [onPairs, setOnPairs] = useState<Set<string>>(new Set(initial.pairs.map((p) => p.id)));
  const [onAreas, setOnAreas] = useState<Set<string>>(new Set(initial.areas.map((a) => a.id)));
  const [sliderOn, setSliderOn] = useState(Boolean(initial.slider));
  const [slider, setSlider] = useState<Slider>(initial.slider ?? DEFAULT_SLIDER);
  const [customRefl, setCustomRefl] = useState<Reflection[]>(initial.reflections.filter((r) => r.custom));
  const [onRefl, setOnRefl] = useState<Set<string>>(new Set(initial.reflections.map((r) => r.id)));
  const [view, setView] = useState<"board" | "candidate">("board");
  const [draft, setDraft] = useState({ domain: "", newDomain: "", a: "", b: "", rb: "", rc: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const allPairs = useMemo(() => [...PAIR_BANK, ...customPairs], [customPairs]);
  const allRefl = useMemo(() => [...REFLECTION_BANK, ...customRefl], [customRefl]);
  const domains = useMemo(() => [...new Set(allPairs.map((p) => p.domain))], [allPairs]);

  const setup: QuestionSetup = {
    version: 1,
    pairs: allPairs.filter((p) => onPairs.has(p.id)),
    areas: AREA_BANK.filter((a) => onAreas.has(a.id)),
    slider: sliderOn ? slider : null,
    reflections: allRefl.filter((r) => onRefl.has(r.id)),
  };

  const activeDomains = [...new Set(setup.pairs.map((p) => p.domain))];
  const thin = activeDomains.filter((d) => setup.pairs.filter((p) => p.domain === d).length < 2);
  const warnings: string[] = [];
  if (thin.length) warnings.push(`Only one item in: ${thin.join(", ")}. The domain report works best with two.`);
  if (setup.pairs.length < 8) warnings.push("Fewer than 8 tradeoffs gives a thin alignment report.");
  if (setup.areas.length > 0 && setup.areas.length < LIMITS.areasMin) warnings.push(`Use at least ${LIMITS.areasMin} priority areas, or none.`);
  const minutes = Math.round(setup.pairs.length * 0.5 + (setup.areas.length ? 3 : 0) + (setup.slider ? 4 : 0) + setup.reflections.length * 1.7);
  const questionCount = setup.pairs.length + (setup.areas.length ? 1 : 0) + (setup.slider ? 1 : 0) + setup.reflections.length;

  function toggle(set: Set<string>, id: string, update: (s: Set<string>) => void) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    update(next);
  }

  function applyPreset(p: PositionType) {
    const s = presetSetup(p);
    setPreset(p);
    setCustomPairs([]);
    setCustomRefl([]);
    setOnPairs(new Set(s.pairs.map((x) => x.id)));
    setOnAreas(new Set(s.areas.map((x) => x.id)));
    setSliderOn(Boolean(s.slider));
    setSlider(s.slider ?? DEFAULT_SLIDER);
    setOnRefl(new Set(s.reflections.map((x) => x.id)));
    setError(null);
  }

  function addPair() {
    const domain = (draft.domain === "__new" ? draft.newDomain : draft.domain || domains[0]).trim();
    if (!domain || !draft.a.trim() || !draft.b.trim()) {
      setError("A custom tradeoff needs a domain and both statements.");
      return;
    }
    const p: Pair = { id: newId("c"), domain, a: draft.a.trim(), b: draft.b.trim(), custom: true };
    setCustomPairs((x) => [...x, p]);
    setOnPairs((s) => new Set(s).add(p.id));
    setDraft((d) => ({ ...d, a: "", b: "", newDomain: "", domain: domain }));
    setError(null);
  }

  function addRefl() {
    if (!draft.rb.trim() || !draft.rc.trim()) {
      setError("A custom prompt needs a board version and a candidate version.");
      return;
    }
    const r: Reflection = { id: newId("cr"), board: draft.rb.trim(), candidate: draft.rc.trim(), custom: true };
    setCustomRefl((x) => [...x, r]);
    setOnRefl((s) => new Set(s).add(r.id));
    setDraft((d) => ({ ...d, rb: "", rc: "" }));
    setError(null);
  }

  function save() {
    setError(null);
    startSaving(async () => {
      const res = await saveSetup(searchId, JSON.stringify(setup));
      if (res.error) setError(res.error);
      else router.push(`/searches/${searchId}?saved=1`);
    });
  }

  const B = view === "board";

  return (
    <div className="setup-grid">
      <div>
        <section className="card">
          <h2>Starting point</h2>
          <div className="grid2" style={{ alignItems: "end" }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="preset">Position type preset</label>
              <select id="preset" value={preset} onChange={(e) => setPreset(e.target.value as PositionType)}>
                <option value="superintendent_principal">Superintendent/Principal</option>
                <option value="superintendent">Superintendent</option>
                <option value="principal">Site principal</option>
                <option value="other">Other district leader</option>
              </select>
            </div>
            <button type="button" className="btn ghost" onClick={() => applyPreset(preset)}>
              Reset to this preset
            </button>
          </div>
          <p className="hint" style={{ fontSize: 14, color: "var(--mute)", margin: "8px 0 0" }}>{POSITION_PRESETS[preset].note}</p>
        </section>

        <section className="card">
          <h2>
            Part 1: Leadership tradeoffs <span className="pill">{setup.pairs.length} of {allPairs.length} on</span>
          </h2>
          {domains.map((d) => (
            <div key={d}>
              <div className="dom-label">{d}</div>
              {allPairs
                .filter((p) => p.domain === d)
                .map((p) => (
                  <label key={p.id} className={`chk ${onPairs.has(p.id) ? "" : "off"}`}>
                    <input type="checkbox" checked={onPairs.has(p.id)} onChange={() => toggle(onPairs, p.id, setOnPairs)} />
                    <span className="t">
                      A. {p.a}
                      <small>B. {p.b}</small>
                    </span>
                    {p.custom ? (
                      <button
                        type="button"
                        className="linklike danger"
                        onClick={(e) => {
                          e.preventDefault();
                          setCustomPairs((x) => x.filter((y) => y.id !== p.id));
                        }}
                      >
                        Remove
                      </button>
                    ) : (
                      <span />
                    )}
                  </label>
                ))}
            </div>
          ))}
          <details className="add-box">
            <summary>Add a custom tradeoff</summary>
            <div className="field">
              <label htmlFor="nd">Domain</label>
              <select id="nd" value={draft.domain || domains[0]} onChange={(e) => setDraft({ ...draft, domain: e.target.value })}>
                {domains.map((d) => (
                  <option key={d}>{d}</option>
                ))}
                <option value="__new">New domain…</option>
              </select>
              {draft.domain === "__new" && (
                <input
                  type="text"
                  aria-label="New domain name"
                  placeholder="New domain name"
                  style={{ marginTop: 8 }}
                  value={draft.newDomain}
                  onChange={(e) => setDraft({ ...draft, newDomain: e.target.value })}
                />
              )}
            </div>
            <div className="grid2">
              <div className="field">
                <label htmlFor="na">Statement A</label>
                <textarea id="na" rows={3} value={draft.a} onChange={(e) => setDraft({ ...draft, a: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="nb">Statement B</label>
                <textarea id="nb" rows={3} value={draft.b} onChange={(e) => setDraft({ ...draft, b: e.target.value })} />
              </div>
            </div>
            <button type="button" className="btn small" onClick={addPair}>
              Add tradeoff
            </button>
          </details>
        </section>

        <section className="card">
          <h2>
            Part 2: Priority areas <span className="pill">{setup.areas.length} of {AREA_BANK.length} on</span>
          </h2>
          <p className="hint" style={{ fontSize: 14, color: "var(--mute)", margin: "0 0 8px" }}>
            People distribute 100 points across the areas that are on, up to {LIMITS.areaPointsMax} each. Turn all off to skip this part.
          </p>
          {AREA_BANK.map((a) => (
            <label key={a.id} className={`chk ${onAreas.has(a.id) ? "" : "off"}`}>
              <input type="checkbox" checked={onAreas.has(a.id)} onChange={() => toggle(onAreas, a.id, setOnAreas)} />
              <span className="t">{a.label}</span>
              <span />
            </label>
          ))}
        </section>

        <section className="card">
          <h2>
            Part 3: Time-balance slider
            <label className="sw">
              <input type="checkbox" checked={sliderOn} onChange={(e) => setSliderOn(e.target.checked)} /> Include
            </label>
          </h2>
          {sliderOn && (
            <>
              <div className="grid2">
                <div className="field">
                  <label htmlFor="sl">Left end</label>
                  <input id="sl" type="text" value={slider.left} onChange={(e) => setSlider({ ...slider, left: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="sr">Right end</label>
                  <input id="sr" type="text" value={slider.right} onChange={(e) => setSlider({ ...slider, right: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="sqb">Board wording</label>
                <textarea id="sqb" rows={4} value={slider.questionBoard} onChange={(e) => setSlider({ ...slider, questionBoard: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="sqc">Candidate wording</label>
                <textarea id="sqc" rows={4} value={slider.questionCandidate} onChange={(e) => setSlider({ ...slider, questionCandidate: e.target.value })} />
              </div>
            </>
          )}
        </section>

        <section className="card">
          <h2>
            Part 4: Reflection prompts <span className="pill">{setup.reflections.length} on</span>
          </h2>
          {allRefl.map((r) => (
            <label key={r.id} className={`chk ${onRefl.has(r.id) ? "" : "off"}`}>
              <input type="checkbox" checked={onRefl.has(r.id)} onChange={() => toggle(onRefl, r.id, setOnRefl)} />
              <span className="t">
                {r.board}
                <small>Candidate: {r.candidate}</small>
              </span>
              {r.custom ? (
                <button
                  type="button"
                  className="linklike danger"
                  onClick={(e) => {
                    e.preventDefault();
                    setCustomRefl((x) => x.filter((y) => y.id !== r.id));
                  }}
                >
                  Remove
                </button>
              ) : (
                <span />
              )}
            </label>
          ))}
          <details className="add-box">
            <summary>Add a custom prompt</summary>
            <div className="field">
              <label htmlFor="rb">Board version</label>
              <textarea id="rb" rows={2} value={draft.rb} onChange={(e) => setDraft({ ...draft, rb: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="rc">Candidate version</label>
              <textarea id="rc" rows={2} value={draft.rc} onChange={(e) => setDraft({ ...draft, rc: e.target.value })} />
            </div>
            <button type="button" className="btn small" onClick={addRefl}>
              Add prompt
            </button>
          </details>
        </section>

        {error && <p className="notice warn" role="alert">{error}</p>}
        <div className="row-actions">
          <button type="button" className="btn" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save questions"}
          </button>
          <a className="btn ghost" href={`/searches/${searchId}`}>
            Cancel
          </a>
        </div>
      </div>

      <aside className="preview">
        <div className="head-row" style={{ marginBottom: 10 }}>
          <b style={{ fontSize: 18 }}>What people will see</b>
          <div className="tabs" role="group" aria-label="Preview as">
            <button type="button" aria-pressed={B} onClick={() => setView("board")}>
              Board
            </button>
            <button type="button" aria-pressed={!B} onClick={() => setView("candidate")}>
              Candidate
            </button>
          </div>
        </div>
        <div className="stats">
          <div className="stat">
            <b>{questionCount}</b>
            <span>Questions</span>
          </div>
          <div className="stat">
            <b>{minutes}</b>
            <span>Minutes, about</span>
          </div>
          <div className="stat">
            <b>{activeDomains.length}</b>
            <span>Domains</span>
          </div>
        </div>
        {warnings.length > 0 && <p className="notice warn" style={{ fontSize: 14 }}>{warnings.join(" ")}</p>}
        <div className="paper">
          <h3>Part 1: Leadership tradeoffs</h3>
          <p className="pr">{B ? "Which side does our district need more from its next leader?" : "Which side better describes how you lead?"}</p>
          <ol>
            {setup.pairs.map((p) => (
              <li key={p.id} className={p.custom ? "c" : ""}>
                <b>{p.domain}:</b> {p.a} <i>or</i> {p.b}
              </li>
            ))}
          </ol>
          {setup.areas.length > 0 && (
            <>
              <h3>Part 2: Priority allocation</h3>
              <p className="pr">
                {B ? "How important is each area to our district's success?" : "Where are your greatest strengths as a leader?"} Distribute 100
                points.
              </p>
              <ol>
                {setup.areas.map((a) => (
                  <li key={a.id}>{a.label}</li>
                ))}
              </ol>
            </>
          )}
          {setup.slider && (
            <>
              <h3>Part 3: Time balance</h3>
              <p className="pr">{B ? setup.slider.questionBoard : setup.slider.questionCandidate}</p>
              <div className="slide-ends">
                <span>{setup.slider.left}</span>
                <span>{setup.slider.right}</span>
              </div>
            </>
          )}
          {setup.reflections.length > 0 && (
            <>
              <h3>Part {setup.slider ? 4 : 3}: Reflection</h3>
              <ol>
                {setup.reflections.map((r) => (
                  <li key={r.id} className={r.custom ? "c" : ""}>
                    {B ? r.board : r.candidate}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
