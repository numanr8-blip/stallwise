"use client";
import { ToolForm } from "../../components/tool-form.tsx";
import { login, signup } from "../actions.ts";

export function AuthForm({ mode, needsCode }: { mode: "login" | "signup"; needsCode?: boolean }) {
  const isNew = mode === "signup";
  return (
    <ToolForm action={isNew ? signup : login} submit={isNew ? "Create account" : "Log in"} busy="One moment…">
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" autoComplete={isNew ? "new-password" : "current-password"} minLength={isNew ? 10 : undefined} required />
        {isNew && <small>At least 10 characters.</small>}</label>
      {needsCode && <label>Signup code<input name="code" autoComplete="off" required />
        <small>This app is private. Ask its owner for the code.</small></label>}
      {isNew && <label className="check"><input name="agree" type="checkbox" required />
        <span>I am 18 or older and accept the <a href="/terms" target="_blank">terms</a> and <a href="/privacy" target="_blank">privacy policy</a>.</span></label>}
    </ToolForm>
  );
}
