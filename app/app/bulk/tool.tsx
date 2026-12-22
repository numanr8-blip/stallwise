"use client";
import { useMemo, useState, useTransition } from "react";
import { CopyButton, DownloadButton } from "../../../components/copy.tsx";
import { count, SampleTag } from "../../../components/ui.tsx";
import { cleanKeywords, MAX_BULK, SCORE_BATCH, toCsv } from "../../../lib/bulk.ts";
import { MAX_TAG_LENGTH } from "../../../lib/grade.ts";
import { scoreKeywords, type BulkScore } from "../../actions.ts";
import { Save } from "../keywords/tool.tsx";

export function BulkTool() {
  const [text, setText] = useState("");
  const [onlyFits, setOnlyFits] = useState(false);
  const [scores, setScores] = useState<Record<string, BulkScore>>({});
  const [live, setLive] = useState(true);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const { rows, duplicates, cut } = useMemo(() => cleanKeywords(text), [text]);

  const shown = onlyFits ? rows.filter((r) => r.fits) : rows;
  const scored = shown.some((r) => scores[r.keyword]);
  const next = shown.filter((r) => !scores[r.keyword]).slice(0, SCORE_BATCH);
  const fits = rows.filter((r) => r.fits).length;
  const similar = rows.filter((r) => r.similarTo).length;
  const score = () => start(async () => {
    const r = await scoreKeywords(next.map((x) => x.keyword));
    setError(r.error ?? r.data?.stopped);
    if (r.data) {
      setLive(r.data.live);
      setScores((s) => ({ ...s, ...Object.fromEntries(r.data!.scores.map((x) => [x.keyword, x])) }));
    }
  });

  return (
    <>
      <div className="card form">
        <label>Your keywords<small>One per line, or separated by commas. Up to {MAX_BULK}.</small>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={"walnut watch stand\nwatch stand for men\nengraved watch holder"} /></label>
      </div>
      {rows.length > 0 && (
        <section className="card">
          <div className="head"><h2>{count(rows.length)} keyword{rows.length === 1 ? "" : "s"} {scored && !live && <SampleTag />}</h2>
            <div className="row">
              <CopyButton text={shown.map((r) => r.keyword).join(", ")} label="Copy list" disabled={!shown.length} />
              <DownloadButton text={toCsv(shown, scores, !live)} name="keywords.csv" type="text/csv" label="Download CSV" />
            </div></div>
          <dl className="facts">
            <div><dt>Fit in a tag</dt><dd>{fits}</dd></div>
            <div><dt>Too long for a tag</dt><dd>{rows.length - fits}</dd></div>
            <div><dt>Repeats removed</dt><dd>{duplicates}</dd></div>
            <div><dt>Near repeats</dt><dd>{similar}</dd></div>
          </dl>
          {cut > 0 && <p className="hint" style={{ marginTop: 14 }}>Only the first {MAX_BULK} are shown. {count(cut)} more were left out.</p>}
          <div className="row" style={{ marginTop: 18, alignItems: "center" }}>
            <button className="btn small" disabled={pending || !next.length} onClick={score}>
              {pending ? "Scoring…" : next.length ? `Score ${scored ? "the next" : "the first"} ${next.length}` : "All scored"}</button>
            <label className="check"><input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} />Only show ones that fit in a tag</label>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>Each score uses one of today’s keyword searches.</p>
          <div aria-live="polite">{error && <p className="error" style={{ marginTop: 10 }}>{error}</p>}</div>
          <div className="scroll"><table>
            <thead><tr><th>Keyword</th><th className="num">Characters</th>{scored && <><th className="num">Opportunity</th><th className="num">Demand</th><th className="num">Difficulty</th><th><span hidden>Save</span></th></>}</tr></thead>
            <tbody>{shown.map((r) => {
              const s = scores[r.keyword];
              return (
                <tr key={r.keyword}>
                  <td>{r.keyword}
                    {!r.fits && <span className="fix">{r.length - MAX_TAG_LENGTH} over the {MAX_TAG_LENGTH}-character tag limit</span>}
                    {r.similarTo && <span className="fix">Nearly the same as “{r.similarTo}”</span>}</td>
                  <td className="num">{r.length}</td>
                  {scored && <><td className="num">{s ? s.opportunity ?? "–" : ""}</td><td className="num">{s ? s.demand ?? "–" : ""}</td><td className="num">{s?.difficulty}</td>
                    <td>{s && <Save keyword={r.keyword} saved={s.saved} />}</td></>}
                </tr>);
            })}</tbody>
          </table></div>
        </section>)}
    </>
  );
}
