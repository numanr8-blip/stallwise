"use client";
import { ToolForm } from "../../../components/tool-form.tsx";
import { count, money, SampleTag } from "../../../components/ui.tsx";
import type { ShopReport } from "../../../lib/shop-report.ts";
import { lookupShop } from "../../actions.ts";

function Report({ r }: { r: ShopReport & { live: boolean } }) {
  const { shop: s } = r;
  return (
    <>
      <section className="card">
        <h2>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a> : s.name} {!r.live && <SampleTag />}</h2>
        <dl className="facts">
          <div><dt>Lifetime sales</dt><dd>{count(s.sold)}</dd></div>
          <div><dt>Average sales a month</dt><dd>{count(r.salesPerMonth ?? 0)}</dd></div>
          <div><dt>Active listings</dt><dd>{count(s.activeListings)}</dd></div>
          <div><dt>Reviews</dt><dd>{count(s.reviewCount)}{s.reviewAverage !== null && ` at ${s.reviewAverage.toFixed(1)}`}</dd></div>
          <div><dt>Price range</dt><dd>{r.lowPrice === null ? "Not available" : `${money(r.lowPrice, s.currency, 0)} to ${money(r.highPrice, s.currency, 0)}`}</dd></div>
          <div><dt>Lifetime revenue, rough estimate</dt><dd>{money(r.estimatedRevenue, s.currency, 0)}</dd></div>
        </dl>
        <p className="hint" style={{ marginTop: 16 }}>Revenue is lifetime sales times today’s median price. It ignores past prices, discounts and what actually sold, so treat it as an order of magnitude.</p>
        <ul className="chips">{r.tags.map((t) => <li key={t.tag}>{t.tag} <small>{t.uses}</small></li>)}</ul>
      </section>
      <section className="card">
        <h2>Listings{r.analysed < s.activeListings && ` (latest ${r.analysed})`}</h2>
        <div className="scroll"><table>
          <thead><tr><th>Listing and first fix</th><th>Grade</th><th className="num">Views</th><th className="num">Favourites</th><th className="num">Price</th></tr></thead>
          <tbody>{r.listings.map((l) => (
            <tr key={l.id}><td>{l.url ? <a href={l.url} target="_blank" rel="noreferrer">{l.title}</a> : l.title}{l.fix && <span className="fix">{l.fix}</span>}</td>
              <td><span className={`pill ${l.letter}`}>{l.letter}</span></td><td className="num">{l.views ? count(l.views) : "–"}</td><td className="num">{count(l.favorites)}</td><td className="num">{money(l.price, s.currency)}</td></tr>))}</tbody>
        </table></div>
      </section>
    </>
  );
}

export const ShopTool = () => (
  <ToolForm action={lookupShop} submit="Analyse shop" busy="Analysing…" inline result={(r) => <Report r={r} />}>
    <label>Shop name or link<input name="shop" placeholder="ShopName" required /></label>
  </ToolForm>
);
