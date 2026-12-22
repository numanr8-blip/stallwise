"use client";
import { useState, useTransition } from "react";
import { ToolForm } from "../../../components/tool-form.tsx";
import { count, money, SampleTag, Scores } from "../../../components/ui.tsx";
import { saveKeyword, searchKeyword, type KeywordResult } from "../../actions.ts";

export function Save({ keyword, saved }: { keyword: string; saved: boolean }) {
  const [done, setDone] = useState(saved);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const f = new FormData();
    f.set("keyword", keyword);
    const r = await saveKeyword({}, f);
    setError(r.error);
    if (r.data) setDone(true);
  });
  return <div><button className="btn quiet small" disabled={done || pending} aria-label={`${done ? "Saved" : "Save"} ${keyword}`} onClick={save}>{done ? "Saved" : "Save keyword"}</button>{error && <p className="error">{error}</p>}</div>;
}

function Report({ r }: { r: KeywordResult }) {
  return (
    <>
      <section className="card">
        <div className="head"><h2>{r.keyword} {!r.live && <SampleTag />}</h2><Save key={r.keyword} keyword={r.keyword} saved={r.saved} /></div>
        <Scores r={r} />
        <p className="hint">Estimates from {r.sample} ranking listings, using {r.usedViews ? "daily views and favourites" : "daily favourites only, because views were not available"}. Etsy does not publish search volume.</p>
        <dl className="facts">
          <div><dt>Competing listings</dt><dd>{count(r.total)}</dd></div>
          <div><dt>Median price</dt><dd>{money(r.medianPrice, r.currency ?? "USD")}</dd></div>
          <div><dt>Confidence</dt><dd>{r.confidence}</dd></div>
        </dl>
      </section>
      {r.sample > 0 && <div className="two">
        <section className="card"><h2>Tags these listings share</h2>
          <ul className="chips">{r.related.map((t) => <li key={t.tag}>{t.tag} <small>{t.uses}</small></li>)}</ul>
          <p className="hint" style={{ marginTop: 14 }}>The number is how many of the {r.sample} listings use the tag.</p></section>
        <section className="card"><h2>Most favourited</h2>
          <div className="scroll"><table><thead><tr><th>Listing</th><th className="num">Favourites</th><th className="num">Price</th></tr></thead>
            <tbody>{r.top.map((t, i) => <tr key={i}><td>{t.url ? <a href={t.url} target="_blank" rel="noreferrer">{t.title}</a> : t.title}</td><td className="num">{count(t.favorites)}</td><td className="num">{money(t.price, t.currency)}</td></tr>)}</tbody></table></div></section>
      </div>}
    </>
  );
}

export const KeywordTool = () => (
  <ToolForm action={searchKeyword} submit="Score keyword" busy="Scoring…" inline result={(r) => <Report r={r} />}>
    <label>Keyword<input name="keyword" maxLength={80} placeholder="walnut watch stand" required /></label>
  </ToolForm>
);
