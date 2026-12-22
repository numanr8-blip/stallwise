"use client";
import { startTransition, useActionState, type ReactNode } from "react";
import type { State } from "../app/actions.ts";

/** A form bound to a server action. Keeps the last result on screen while the next one loads. */
export function ToolForm<T>({ action, submit, busy, inline, disabled, children, result }: {
  action: (s: State<T>, f: FormData) => Promise<State<T>>;
  submit: string; busy: string; inline?: boolean; disabled?: boolean; children: ReactNode; result?: (data: T) => ReactNode;
}) {
  const [state, run, pending] = useActionState(action, {} as State<T>);
  return (
    <>
      {/* onSubmit rather than action=, because React clears the fields after a form action. */}
      <form className={inline ? "row" : "form"} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)); }}>
        {children}
        <div><button className="btn" disabled={pending || disabled}>{pending ? busy : submit}</button></div>
      </form>
      <div aria-live="polite" className="stack">
        {state.error && <p className="error">{state.error}</p>}
        {state.data && result?.(state.data)}
      </div>
    </>
  );
}
