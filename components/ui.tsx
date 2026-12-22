import type { KeywordReport } from "../lib/scoring.ts";

export const money = (n: number | null, currency = "USD", digits = 2) =>
  n === null ? "Not available" : new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
export const count = (n: number) => n.toLocaleString("en-US");

const tone = (good: number) => (good >= 60 ? "var(--good)" : good >= 40 ? "var(--mid)" : "var(--bad)");

function Meter({ name, value, good }: { name: string; value: number | null; good: number }) {
  return (
    <div className="meter">
      <b>{name}</b>
      <div className="track" aria-hidden><i style={{ width: `${value ?? 0}%`, ["--c" as string]: tone(good) }} /></div>
      <span>{value === null ? "No data" : <><strong>{value}</strong> / 100</>}</span>
    </div>
  );
}

export function Scores({ r }: { r: Pick<KeywordReport, "demand" | "difficulty" | "opportunity"> }) {
  return (
    <div className="meters">
      <Meter name="Demand" value={r.demand} good={r.demand ?? 0} />
      <Meter name="Difficulty" value={r.difficulty} good={100 - r.difficulty} />
      <Meter name="Opportunity" value={r.opportunity} good={r.opportunity ?? 0} />
    </div>
  );
}

export const SampleTag = () => <span className="sample">Sample data</span>;
