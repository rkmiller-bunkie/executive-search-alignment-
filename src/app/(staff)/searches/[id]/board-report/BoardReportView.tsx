import { AGREEMENT_LABEL, areaAgreement, pairAgreement, sliderAgreement, summarizeBoard, type Agreement } from "@/lib/board-agreement";
import { formatDate } from "@/lib/labels";
import type { BoardSnapshot } from "@/lib/reports";
import { Legend, ReportFooter, ReportHeader, TradeoffScale } from "../report-parts";

export function BoardReportView({ snapshot, frozen, meta, backHref }: { snapshot: BoardSnapshot; frozen: boolean; meta: string; backHref: string }) {
  const r = snapshot.report;
  const domains = [...new Set(r.pairs.map((p) => p.pair.domain))];
  const summary = summarizeBoard(r);
  const agreed = summary.counts.strong + summary.counts.general + summary.counts.mostly;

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
          Trustees agree on {agreed} of {r.pairs.length} tradeoffs, {summary.counts.strong + summary.counts.general} of them
          unanimously.{" "}
          {summary.diverge.length
            ? `Views diverge on ${summary.diverge.length} ${summary.diverge.length === 1 ? "item" : "items"}, worth discussing with the full board before candidate interviews.`
            : "No items show a real divide."}
        </p>
        <div className="kpis">
          <div className="kpi d">
            <b>{snapshot.responded}</b>
            <span>Trustees responded</span>
          </div>
          <div className="kpi a">
            <b>{summary.counts.strong + summary.counts.general}</b>
            <span>Unanimous items</span>
          </div>
          <div className="kpi e">
            <b>{summary.counts.mostly}</b>
            <span>Mostly agree</span>
          </div>
          <div className="kpi g">
            <b>{summary.counts.divided}</b>
            <span>Divided items</span>
          </div>
        </div>
      </div>
      <p className="lede no-break" style={{ fontSize: 14 }}>
        Trustees are shown as Trustee A, B, C so the report can be shared with the full board at a properly noticed meeting.
        The letters don&apos;t follow seating or alphabetical order.
      </p>

      <section className="rsec">
        <h2>Summary</h2>
        <div className="summary-grid">
          <div>
            <h3>Where the board agrees</h3>
            {summary.agree.length ? (
              <ul>
                {summary.agree.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="lede">No tradeoffs where trustees clearly agree.</p>
            )}
          </div>
          <div>
            <h3>Where views diverge</h3>
            {summary.diverge.length ? (
              <ul>
                {summary.diverge.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="lede">No items where trustees are clearly divided.</p>
            )}
          </div>
        </div>
        {summary.topPriorities.length > 0 && (
          <p style={{ margin: "16px 0 0" }}>
            <b>Top priorities by points:</b> {summary.topPriorities.join(" · ")}
          </p>
        )}
      </section>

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
                  <AgreementFlag level={pairAgreement(p)} />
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
                        <span style={{ marginLeft: 8 }}>
                          <AgreementFlag level={areaAgreement(a)} />
                        </span>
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
                Trustees ranged from {r.slider.min * 10}% to {r.slider.max * 10}% {r.slider.right.toLowerCase()} time.{" "}
                <AgreementFlag level={sliderAgreement(r.slider.min, r.slider.max)} />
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

const FLAG_CLASS: Record<Agreement, string> = { strong: "agree-strong", general: "agree", mostly: "agree-mostly", divided: "divided" };

function AgreementFlag({ level }: { level: Agreement }) {
  return <span className={`flag ${FLAG_CLASS[level]}`}>{AGREEMENT_LABEL[level]}</span>;
}
