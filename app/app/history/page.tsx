import { Blocks } from "../../../components/blocks.tsx";
import { requireUser } from "../../../lib/auth.ts";
import { AI_FORMS } from "../../../lib/ai-forms.ts";
import { db } from "../../../lib/db.ts";
import { KEEP, listResults } from "../../../lib/history.ts";
import { removeAiResult } from "../../actions.ts";

export const metadata = { title: "AI history" };

export default async function Page() {
  const user = await requireUser();
  const results = await listResults(db(), user.id);
  return (
    <>
      <header><h1>AI history</h1><p className="lede">Results are saved here so you do not pay for them twice. The newest {KEEP} are kept.</p></header>
      {results.length === 0 && <p>Nothing here yet. Results from the AI idea tools appear after you run one.</p>}
      {results.map((r) => (
        <details key={r.id} className="card">
          <summary><strong>{r.title}</strong> <span className="hint">{AI_FORMS[r.kind].name}, {new Date(r.createdAt * 1000).toISOString().slice(0, 10)}</span></summary>
          <div className="stack" style={{ marginTop: 16 }}>
            <Blocks blocks={r.blocks} name={AI_FORMS[r.kind].name} />
            <form action={removeAiResult}><input type="hidden" name="id" value={r.id} /><button className="btn quiet small">Delete this result</button></form>
          </div>
        </details>))}
    </>
  );
}
