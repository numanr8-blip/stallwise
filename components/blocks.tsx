import { blocksToText, type Block } from "../lib/ai-forms.ts";
import { CopyButton, DownloadButton } from "./copy.tsx";

export function Blocks({ blocks, name }: { blocks: Block[]; name: string }) {
  const text = blocksToText(blocks);
  return (
    <section className="card">
      <div className="head"><h2>{name}</h2><div className="row"><CopyButton text={text} label="Copy all" /><DownloadButton text={text} name="stallwise-result.txt" type="text/plain" label="Download" /></div></div>
      <ul className="parts">{blocks.map((b, i) => (
        <li key={i} className="block">
          <div className="head"><h3>{b.title}</h3>{(b.text || b.tags) && <CopyButton text={b.text ?? b.tags!.join(", ")} label="Copy" />}</div>
          {b.text && <p className="prose">{b.text}</p>}
          {b.colors && <ul className="swatches">{b.colors.map((c) => <li key={c.hex + c.name}><i style={{ background: c.hex }} aria-hidden /><span><strong>{c.name}</strong> {c.hex}<br />{c.use}</span></li>)}</ul>}
          {b.lists?.map((l, j) => <div key={j}><strong>{l.label}</strong><ul>{l.items.map((x, k) => <li key={k}>{x}</li>)}</ul></div>)}
          {b.tags && b.tags.length > 0 && <ul className="chips">{b.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
        </li>))}</ul>
    </section>
  );
}
