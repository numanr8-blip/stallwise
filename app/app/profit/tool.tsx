"use client";
import { useState } from "react";
import { DEFAULT_FEES, profit, type FeeInput } from "../../../lib/fees.ts";

const FIELDS: [keyof FeeInput, string][] = [
  ["price", "Item price"], ["shippingCharged", "Shipping you charge"], ["itemCost", "Cost to make"], ["shippingCost", "Cost to ship"],
];
const RATES: [keyof FeeInput, string][] = [
  ["listingFee", "Listing fee"], ["transactionPct", "Transaction fee, %"], ["processingPct", "Payment processing, %"], ["processingFixed", "Payment processing, fixed"], ["adsPct", "Offsite ads, %"],
];
const START: FeeInput = { ...DEFAULT_FEES, price: 30, shippingCharged: 5, itemCost: 8, shippingCost: 5 };

export function ProfitTool() {
  // Text state, so a field can be empty while someone types.
  const [v, setV] = useState(() => Object.fromEntries(Object.entries(START).map(([k, n]) => [k, String(n)])));
  const input = Object.fromEntries(Object.entries(v).map(([k, s]) => [k, Math.max(0, Number(s) || 0)])) as FeeInput;
  const p = profit(input);
  const n = (x: number) => x.toFixed(2);
  const field = ([key, name]: [keyof FeeInput, string]) => (
    <label key={key}>{name}<input type="number" min={0} step="any" inputMode="decimal" value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} /></label>
  );
  return (
    <div className="two">
      <div className="card form"><div className="two">{FIELDS.map(field)}</div><h2>Etsy fees</h2><p className="hint">Starting values are for US sellers.</p><div className="two">{RATES.map(field)}</div></div>
      <section className="card" aria-live="polite">
        <h2>You keep</h2>
        <p className="total" style={{ color: p.net < 0 ? "var(--bad)" : "var(--good)" }}>{n(p.net)}</p>
        <p className="hint">{p.margin === null ? "Enter a price to see the margin." : `${p.margin.toFixed(1)}% of what the buyer pays`}</p>
        <table style={{ marginTop: 18 }}><tbody>
          {([["Buyer pays", p.revenue], ["Listing fee", -input.listingFee], ["Transaction fee", -p.transaction], ["Payment processing", -p.processing], ["Offsite ads", -p.ads], ["Making and shipping", -(input.itemCost + input.shippingCost)]] as const)
            .map(([k, x]) => <tr key={k}><td>{k}</td><td className="num">{n(x || 0)}</td></tr>)}
          <tr><td><strong>Break-even item price</strong></td><td className="num"><strong>{p.breakEven === null ? "None" : n(p.breakEven)}</strong></td></tr>
        </tbody></table>
      </section>
    </div>
  );
}
