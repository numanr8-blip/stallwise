"use client";
import { useState } from "react";
import { CopyButton, DownloadButton } from "../../../components/copy.tsx";
import { SHARING, shopPolicy, type PolicyInput, type Share } from "../../../lib/policy.ts";

const FIELDS = [["shop", "Shop name", "text"], ["seller", "Your name or business name", "text"], ["email", "Contact email", "email"], ["country", "Country you sell from", "text"]] as const;

export function PolicyTool({ today }: { today: string }) {
  const [years, setYears] = useState("6");
  const [v, setV] = useState<Omit<PolicyInput, "years">>({ shop: "", seller: "", email: "", country: "", sharing: ["delivery"], custom: false, newsletter: false, europe: true, date: today });
  const missing = FIELDS.filter(([k]) => !v[k].trim());
  const n = Math.min(30, Math.max(1, Math.round(Number(years)) || 1));
  // Blanks show as [brackets], so a gap is never published unnoticed.
  const filled = Object.fromEntries(FIELDS.map(([k, name]) => [k, v[k].trim() || `[${name}]`]));
  const text = shopPolicy({ ...v, ...filled, years: n });
  const tick = (name: string, checked: boolean, set: (on: boolean) => void) => <label className="check" key={name}><input type="checkbox" checked={checked} onChange={(e) => set(e.target.checked)} />{name}</label>;
  return (
    <div className="two">
      <div className="card form">
        {FIELDS.map(([k, name, type]) => <label key={k}>{name}<input type={type} value={v[k]} maxLength={100} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>)}
        <label>Years you keep order records<small>Tax rules in your country may set a minimum.</small><input type="number" min={1} max={30} value={years} onChange={(e) => setYears(e.target.value)} /></label>
        <h2>Who gets buyer details</h2>
        {(Object.keys(SHARING) as Share[]).map((k) => tick(SHARING[k][0], v.sharing.includes(k), (on) => setV({ ...v, sharing: (Object.keys(SHARING) as Share[]).filter((s) => (s === k ? on : v.sharing.includes(s))) })))}
        <h2>About your shop</h2>
        {tick("I make personalised items", v.custom, (custom) => setV({ ...v, custom }))}
        {tick("I send a newsletter to people who agreed", v.newsletter, (newsletter) => setV({ ...v, newsletter }))}
        {tick("I sell to Europe or the UK", v.europe, (europe) => setV({ ...v, europe }))}
      </div>
      <section className="card">
        <div className="head"><h2>Your policy</h2><div className="row"><CopyButton text={text} label="Copy" /><DownloadButton text={text} name="privacy-policy.txt" type="text/plain" label="Download" /></div></div>
        {missing.length > 0 && <p className="hint" style={{ marginTop: 8 }}>Still to fill in: {missing.map(([, name]) => name.toLowerCase()).join(", ")}.</p>}
        <p className="prose" style={{ overflowWrap: "anywhere" }}>{text}</p>
      </section>
    </div>
  );
}
