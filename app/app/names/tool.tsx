"use client";
import { useMemo, useState } from "react";
import { CopyButton } from "../../../components/copy.tsx";
import { shopNames, STYLES, type Style } from "../../../lib/names.ts";

const PAGE = 12;

export function NamesTool() {
  const [sells, setSells] = useState("");
  const [own, setOwn] = useState("");
  const [style, setStyle] = useState<Style>("warm");
  const [shown, setShown] = useState(PAGE);
  const names = useMemo(() => shopNames(sells, own, style), [sells, own, style]);
  const edit = <T,>(set: (v: T) => void) => (v: T) => { set(v); setShown(PAGE); };
  return (
    <>
      <div className="card form">
        <div className="row">
          <label>What you sell<small>A few words, such as “ceramic mugs, bowls”</small><input value={sells} maxLength={100} onChange={(e) => edit(setSells)(e.target.value)} /></label>
          <label>A name or word you like<small>Optional, such as your first name</small><input value={own} maxLength={40} onChange={(e) => edit(setOwn)(e.target.value)} /></label>
          <label>Style<select value={style} onChange={(e) => edit(setStyle)(e.target.value as Style)}>{Object.entries(STYLES).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}</select></label>
        </div>
      </div>
      {names.length > 0 ? (
        <section className="card">
          <h2>{names.length} ideas</h2>
          <p className="hint" style={{ marginTop: 8 }}>These have not been checked. A name can be taken even if its Etsy page is empty, and it can be someone’s trademark. Search for it before you use it.</p>
          <div className="scroll"><table>
            <thead><tr><th>Name</th><th className="num">Characters</th><th><span hidden>Actions</span></th></tr></thead>
            <tbody>{names.slice(0, shown).map((n) => (
              <tr key={n}><td><strong>{n}</strong></td><td className="num">{n.length}</td>
                <td><div className="row" style={{ alignItems: "center", justifyContent: "end" }}><a href={`https://www.etsy.com/shop/${n}`} target="_blank" rel="noreferrer" aria-label={`Look up ${n} on Etsy`}>Look up on Etsy</a><CopyButton text={n} label="Copy" /></div></td></tr>))}</tbody>
          </table></div>
          {shown < names.length && <button className="btn quiet small" style={{ marginTop: 14 }} onClick={() => setShown(shown + PAGE)}>Show more</button>}
        </section>
      ) : (sells || own) && <p>No names fit yet. Use a few short words in English letters.</p>}
    </>
  );
}
