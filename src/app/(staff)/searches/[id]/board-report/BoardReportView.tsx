import { formatDate } from "@/lib/labels";
import type { BoardSnapshot } from "@/lib/reports";
import { Legend, ReportFooter, ReportHeader, TradeoffScale } from "../report-parts";

export function BoardReportView({ snapshot, frozen, meta, backHref }: { snapshot: BoardSnapshot; frozen: boolean; meta: string; backHref: string }) {
  const r = snapshot.report;
  const domains = [...new Set(r.pairs.map((p) => p.pair.domain))];
  const agreed = r.pairs.filter((p) => !p.disagreement).length;

  return (
    <article className="report">
      <ReportHeader
        title="Board alignment check"
        meta={meta}
        frozenOn={frozen ? formatDate(snapshot.generatedAt) : null}
        backHref={backHref}
      />

      <div className="report-head">
        <p className="finding">
          Trustees broadly agree on {agreed} of {r.pairs.length} tradeoffs.{" "}
          {r.disagreements.length
            ? `${r.disagreements.length} ${r.disagreements.length === 1 ? "item shows" : "items show"} real disagreement and should be discussed with the full board before candidate interviews.`
            : "No items show major disagreement."}
        </p>
        <div className="kpis">
          <div className="kpi d">
            <b>{snapshot.responded}</b>
            <span>Trustees responded</span>
          </div>
          <div className="kpi g">
            <b>{r.disagreements.length}</b>
            <span>Disagreements</span>
          </div>
        </div>
      </div>
      <p className="lede no-break" style={{ fontSize: 14 }}>
        Trustees are shown as Trustee A, B, C so the report can be shared with the full board at a properly noticed meeting.
        The letters don&apos;t follow seating or alphabetical order.
      </p>

      {r.disagreements.length > 0 && (
        <section className="rsec">
          <h2>Disagreements to resolve</h2>
          <p className="lede">Trustees 3 or more scale points apart on a tradeoff, 20 or more points apart on a priority area, or 4 or more positions apart on the time slider.</p>
          <div className="flags">
            {r.disagreements.map((d) => (
              <div className="fc" key={d.title}>
                <b>{d.title}</b>
                <p>{d.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rsec">
        <h2>Leadership tradeoffs by domain</h2>
        <p className="lede">Each line runs from statement A (left) to statement B (right).</p>
        <Legend withCandidate={false} />
        {domains.map((d) => (
          <div className="rdom" key={d}>
            <h3>{d}</h3>
            {r.pairs
              .filter((p) => p.pair.domain === d)
              .map((p) => (
                <div className="ritem" key={p.pair.id}>
                  <div className="a">
                    {p.index + 1}. A. {p.pair.a}
                  </div>
                  <TradeoffScale p={p} />
                  <div className="b">B. {p.pair.b}</div>
                  <span className={`flag ${p.disagreement ? "significant" : "aligned"}`}>
                    {p.disagreement ? `Disagreement · spread ${p.spread}` : `Average ${p.avg.toFixed(1)}`}
                  </span>
                </div>
              ))}
          </div>
        ))}
      </section>

      {(r.areas.length > 0 || r.slider) && (
        <section className="rsec rsplit">
          {r.areas.length > 0 && (
            <div>
              <h2>Priority points</h2>
              <p className="lede">Board average out of 100, with the lowest and highest trustee.</p>
              {[...r.areas]
                .sort((x, y) => y.avg - x.avg)
                .map((a) => (
                  <div className="prow" key={a.area.id}>
                    <span>{a.area.label}</span>
                    <div className="pb">
                      <div>
                        <i className="board" style={{ width: `${(a.avg / 40) * 80}%` }} />
                        {Math.round(a.avg)}
                        <span className="range">
                          {" "}
                          ({a.min}–{a.max})
                        </span>
                        {a.disagreement && <b className="gaptxt significant"> · disagreement</b>}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
          {r.slider && (
            <div>
              <h2>Time balance</h2>
              <p className="lede">
                Where trustees believe the role&apos;s time should go, from {r.slider.left} to {r.slider.right}.
              </p>
              <div className="trow">
                <b>Board average</b>
                <div className="tbar">
                  <div className="tp" style={{ flexBasis: `${100 - Math.round(r.slider.avg * 10)}%` }}>
                    {100 - Math.round(r.slider.avg * 10)}% {r.slider.left.toLowerCase()}
                  </div>
                  <div className="ts" style={{ flexBasis: `${Math.round(r.slider.avg * 10)}%` }}>
                    {Math.round(r.slider.avg * 10)}%
                  </div>
                </div>
              </div>
              <p className="lede">
                Trustees ranged from {r.slider.min * 10}% to {r.slider.max * 10}% {r.slider.right.toLowerCase()} time.
              </p>
              {r.slider.explanations.map((e) => (
                <blockquote className="quote" key={e.label}>
                  &ldquo;{e.text}&rdquo;
                  <cite>{e.label}</cite>
                </blockquote>
              ))}
            </div>
          )}
        </section>
      )}

      {r.reflections.length > 0 && (
        <section className="rsec iq">
          <h2>Trustee reflections</h2>
          {r.reflections.map((x) => (
            <div className="refl" key={x.reflection.id}>
              <b>{x.reflection.board}</b>
              {x.answers.map((a) => (
                <p key={a.label}>
                  <span className="who">{a.label}:</span> {a.text}
                </p>
              ))}
            </div>
          ))}
        </section>
      )}

      <ReportFooter responded={snapshot.responded} invited={snapshot.invited} />
    </article>
  );
}
