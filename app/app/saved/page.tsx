import Link from "next/link";
import { count, SampleTag } from "../../../components/ui.tsx";
import { requireUser } from "../../../lib/auth.ts";
import { db } from "../../../lib/db.ts";
import { removeKeyword } from "../../actions.ts";

export const metadata = { title: "Saved keywords" };
type Saved = { keyword: string; demand: number | null; difficulty: number; opportunity: number | null; total: number; live: number; saved_at: number };

export default async function Page() {
  const user = await requireUser();
  const rows = (await db().all("select * from saved_keywords where user_id = ? order by opportunity desc", user.id)) as Saved[];
  return (
    <>
      <header><h1>Saved keywords</h1><p className="lede">Best opportunity first. Scores are from the day you saved them.</p></header>
      {rows.length === 0 ? <p>Nothing saved yet. <Link href="/app/keywords">Score a keyword</Link> and save it to compare here.</p> : (
        <div className="card"><div className="scroll" style={{ marginTop: 0 }}><table>
          <thead><tr><th>Keyword</th><th className="num">Opportunity</th><th className="num">Demand</th><th className="num">Difficulty</th><th className="num">Listings</th><th>Saved</th><th><span hidden>Remove</span></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.keyword}><td>{r.keyword} {!r.live && <SampleTag />}</td><td className="num">{r.opportunity ?? "–"}</td><td className="num">{r.demand ?? "–"}</td><td className="num">{r.difficulty}</td><td className="num">{count(r.total)}</td>
              <td>{new Date(r.saved_at * 1000).toISOString().slice(0, 10)}</td>
              <td><form action={removeKeyword}><input type="hidden" name="keyword" value={r.keyword} /><button className="btn quiet small" aria-label={`Remove ${r.keyword}`}>Remove</button></form></td></tr>))}</tbody>
        </table></div></div>)}
    </>
  );
}
