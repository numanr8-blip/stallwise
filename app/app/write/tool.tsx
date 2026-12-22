"use client";
import { useState } from "react";
import { GradeCard } from "../../../components/grade-card.tsx";
import { ToolForm } from "../../../components/tool-form.tsx";
import { writeWithAi } from "../../actions.ts";

function Copy({ text }: { text: string }) {
  const [label, setLabel] = useState("Copy");
  return <button className="btn quiet small" onClick={() => navigator.clipboard.writeText(text).then(() => setLabel("Copied"), () => setLabel("Copy failed"))}>{label}</button>;
}

export const WriteTool = () => (
  <ToolForm action={writeWithAi} submit="Write listing" busy="Writing, this can take a minute…" result={(r) => (
    <>
      {r.missing.length > 0 && <section className="banner"><strong>Add these before you publish</strong><ul>{r.missing.map((m) => <li key={m}>{m}</li>)}</ul></section>}
      <section className="card stack">
        <div><div className="head"><h2>Title</h2><Copy key={r.title} text={r.title} /></div><p className="prose">{r.title}</p></div>
        <div><div className="head"><h2>Tags ({r.tags.length} of 13)</h2><Copy key={r.tags.join()} text={r.tags.join(", ")} /></div><ul className="chips">{r.tags.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div><div className="head"><h2>Description</h2><Copy key={r.description} text={r.description} /></div><p className="prose">{r.description}</p></div>
      </section>
      <GradeCard title="Grade for this text" grade={r.grade} />
    </>
  )}>
    <label>Main keyword<input name="keyword" maxLength={80} placeholder="walnut watch stand" required /></label>
    <label>About the item<textarea name="product" maxLength={6000} required /><small>What it is, material, size, who it is for, how it is made, delivery time.</small></label>
  </ToolForm>
);
