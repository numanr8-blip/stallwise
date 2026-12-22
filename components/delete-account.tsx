"use client";
import { useActionState } from "react";
import { removeAccount } from "../app/actions.ts";

export function DeleteAccount() {
  const [state, run, pending] = useActionState(removeAccount, {});
  return (
    <form className="form" action={run}>
      <p>This deletes your login, saved keywords, usage counts and shop connections straight away. It cannot be undone.</p>
      <label>Confirm your password<input name="password" type="password" autoComplete="current-password" required /></label>
      <div><button className="btn danger" disabled={pending}>{pending ? "Deleting…" : "Delete my account"}</button></div>
      <p className="error" aria-live="polite">{state.error}</p>
    </form>
  );
}
