import type { Grade } from "../lib/grade.ts";

export function GradeCard({ title, grade, children }: { title: string; grade: Grade; children?: React.ReactNode }) {
  return (
    <section className="card">
      <div className="grade">
        <div className={`letter ${grade.letter}`} aria-label={`Grade ${grade.letter}`}>{grade.letter}</div>
        <div><h2>{title}</h2><p className="hint">{grade.score} out of 100, biggest gains first {children}</p></div>
      </div>
      <ul className="parts">
        {grade.parts.map((p) => (
          <li key={p.name}>
            <div className="bar"><h3>{p.name}</h3><span className="num">{p.score} / 100</span></div>
            {p.fixes.length > 0 && <ul>{p.fixes.map((f) => <li key={f}>{f}</li>)}</ul>}
          </li>
        ))}
      </ul>
      {grade.skipped.length > 0 && <p className="hint">Not graded, because there was not enough data: {grade.skipped.join(", ").toLowerCase()}.</p>}
    </section>
  );
}
