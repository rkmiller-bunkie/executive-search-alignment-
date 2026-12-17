import { formatDate } from "@/lib/labels";
import { listeningNotes, summarizeAlignment, type InterviewGuide } from "@/lib/guide";
import type { CandidateSnapshot } from "@/lib/reports";
import { LEVEL_LABEL, Legend, ReportFooter, ReportHeader, TradeoffScale } from "../../report-parts";

export function CandidateReportView({
  snapshot,
  frozen,
  meta,
  backHref,
  guide,
  guideHref,
}: {
  snapshot: CandidateSnapshot;
  frozen: boolean;
  meta: string;
  backHref: string;
  /** Finalized shared interview guide, if any. */
  guide: InterviewGuide | null;
  guideHref: string;
}) {
  const r = snapshot.report;
  const name = snapshot.candidateName;
  const significant = r.counts.significant;
  const summary = summarizeAlignment(r);
  const notes = guide ? listeningNotes(guide, r) : [];
  return (
    <article className="report">
      <ReportHeader
        title={`Alignment report: ${name}`}
        meta={meta}
        frozenOn={frozen ? formatDate(snapshot.generatedAt) : null}
        backHref={backHref}
      />

      <div className="report-head">
        <p className="finding">{r.finding}</p>
        <div className="kpis">
          <div className="kpi a">
            <b>{r.counts.aligned}</b>
            <span>Aligned items</span>
          </div>
          <div className="kpi e">
            <b>{r.counts.explore}</b>
            <span>Worth exploring</span>
          </div>
          <div className="kpi g">
            <b>{significant}</b>
            <span>Significant gaps</span>
          </div>
          <div className="kpi d">
            <b>{r.board.disagreements.length}</b>
            <span>Board disagreements</span>
          </div>
        </div>
      </div>

      <section className="rsec">
        <h2>Summary of alignment</h2>
        <div className="summary-grid">
          <div>
            <h3>Strongest alignment</h3>
            {summary.strongest.length ? (
              <ul>
                {summary.strongest.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="lede">No items where the board feels strongly and {name} clearly matches.</p>
            )}
          </div>
          <div>
            <h3>Largest differences</h3>
            {summary.differences.length ? (
              <ul>
                {summary.differences.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="lede">No tradeoffs with a notable difference.</p>
            )}
          </div>
        </div>
      </section>

      <section className="rsec">
        <h2>Leadership tradeoffs by domain</h2>
        <p className="lede">Each line runs from statement A (left) to statement B (right). The gap is the distance between the board average and the candidate.</p>
        <Legend withCandidate />
        {r.domains.map((d) => (
          <div className="rdom" key={d.domain}>
            <h3>
              {d.domain}
              <small>Largest gap {d.largestGap.toFixed(1)}</small>
            </h3>
            {d.items.map((p) => (
              <div className="ritem" key={p.pair.id}>
                <div className="a">
                  {p.index + 1}. A. {p.pair.a}
                </div>
                <TradeoffScale p={p} candidate={p.candidate} level={p.level} />
                <div className="b">B. {p.pair.b}</div>
                <span className={`flag ${p.level}`}>
                  {LEVEL_LABEL[p.level]} · {p.gap.toFixed(1)}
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
              <p className="lede">Board average versus candidate, out of 100 points.</p>
              <div className="legend">
                <span>
                  <i className="sq board" />
                  Board average
                </span>
                <span>
                  <i className="sq cand" />
                  Candidate
                </span>
              </div>
              {r.areas.map((a) => (
                <div className="prow" key={a.area.id}>
                  <span>{a.area.label}</span>
                  <div className="pb">
                    <div>
                      <i className="board" style={{ width: `${(a.boardAvg / 40) * 80}%` }} />
                      {Math.round(a.boardAvg)}
                    </div>
                    <div>
                      <i className="cand" style={{ width: `${(a.candidate / 40) * 80}%` }} />
                      {a.candidate}
                      {a.level !== "aligned" && <b className={`gaptxt ${a.level}`}> · gap {Math.round(a.gap)}</b>}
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
                {r.slider.left} to {r.slider.right}: where the role&apos;s time should go (board) and would go (candidate).
              </p>
              <TimeBar label="Board average" value={r.slider.boardAvg} left={r.slider.left} right={r.slider.right} />
              <TimeBar label={name} value={r.slider.candidate} left={r.slider.left} right={r.slider.right} />
              <p className="lede" style={{ margin: 0 }}>
                Gap of {r.slider.gap.toFixed(1)} scale points: {LEVEL_LABEL[r.slider.level].toLowerCase()}. Board responses ranged from{" "}
                {r.slider.boardMin * 10}% to {r.slider.boardMax * 10}% {r.slider.right.toLowerCase()} time.
              </p>
              <blockquote className="quote">
                &ldquo;{r.slider.explanation}&rdquo;
                <cite>{name}, time balance explanation</cite>
              </blockquote>
            </div>
          )}
        </section>
      )}

      {r.board.disagreements.length > 0 && (
        <section className="rsec">
          <h2>Board disagreements</h2>
          <p className="lede">Items where trustees were far apart. Worth keeping in mind when interpreting the gaps above.</p>
          <div className="flags">
            {r.board.disagreements.map((d) => (
              <div className="fc" key={d.title}>
                <b>{d.title}</b>
                <p>{d.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rsec no-print facilitator-only">
        <h2>
          Shared questions to listen closely to <span className="pill">Facilitator only · not printed</span>
        </h2>
        {!guide ? (
          <p className="lede" style={{ margin: 0 }}>
            Every candidate is asked the same questions from the <a href={guideHref}>shared interview guide</a>. Once it&apos;s
            finalized, this section shows which of those questions touch on {name}&apos;s largest differences from the board.
          </p>
        ) : notes.length === 0 ? (
          <p className="lede" style={{ margin: 0 }}>
            None of the shared questions cover a notable difference for {name}. Listen to all answers as usual.
          </p>
        ) : (
          <>
            <p className="lede">
              Every candidate is asked the same questions. These notes only point to where {name}&apos;s own answers differed from
              the board, so you know where to listen closely. Don&apos;t share them with the panel or change the questions.
            </p>
            <ol className="qs">
              {notes.map((n) => (
                <li key={n.topicIndex}>
                  {n.question}
                  <span>{n.note}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      {r.reflections.length > 0 && (
        <section className="rsec">
          <h2>{name}&apos;s reflections</h2>
          {r.reflections.map((x) => (
            <div className="refl" key={x.reflection.id}>
              <b>{x.reflection.candidate}</b>
              <p>{x.text}</p>
            </div>
          ))}
        </section>
      )}

      <ReportFooter responded={snapshot.responded} invited={snapshot.invited} />
    </article>
  );
}

function TimeBar({ label, value, left, right }: { label: string; value: number; left: string; right: string }) {
  const s = Math.round(value * 10);
  const p = 100 - s;
  return (
    <div className="trow">
      <b>{label}</b>
      <div className="tbar">
        <div className="tp" style={{ flexBasis: `${p}%` }}>
          {p >= 20 ? `${p}% ${left.toLowerCase()}` : ""}
        </div>
        <div className="ts" style={{ flexBasis: `${s}%` }}>
          {s >= 20 ? `${s}%` : ""}
        </div>
      </div>
      <span className="sr">
        {p}% {left}, {s}% {right}
      </span>
    </div>
  );
}
