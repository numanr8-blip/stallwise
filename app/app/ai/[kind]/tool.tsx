"use client";
import Link from "next/link";
import { Blocks } from "../../../../components/blocks.tsx";
import { ToolForm } from "../../../../components/tool-form.tsx";
import { AI_FORMS, type AiKind, type Field } from "../../../../lib/ai-forms.ts";
import { runAiTool } from "../../../actions.ts";

// No maxLength on long fields: browsers cut pasted text without saying so. The server reports it instead.
const control = (f: Field) =>
  f.options ? <select name={f.name}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
    : f.long ? <textarea name={f.name} required={f.required} placeholder={f.placeholder} />
      : <input name={f.name} required={f.required} placeholder={f.placeholder} />;

export function AiTool({ kind, ready }: { kind: AiKind; ready: boolean }) {
  const form = AI_FORMS[kind];
  return (
    <ToolForm action={runAiTool} submit={form.submit} busy={form.busy} disabled={!ready} result={(r) => (
      <>
        <p className="banner">{form.caution}</p>
        <Blocks blocks={r.blocks} name="Result" />
        <p className="hint">{r.saved ? <>Saved in <Link href="/app/history">AI history</Link>.</> : "This result could not be saved. Copy it before you leave the page."}</p>
      </>
    )}>
      <input type="hidden" name="kind" value={kind} />
      {(form.fields as Field[]).map((f) => <label key={f.name}>{f.label}{f.hint && <small>{f.hint}</small>}{control(f)}</label>)}
    </ToolForm>
  );
}
