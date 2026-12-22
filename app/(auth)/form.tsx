"use client";
import { ToolForm } from "../../components/tool-form.tsx";
import { login, signup } from "../actions.ts";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isNew = mode === "signup";
  return (
    <ToolForm action={isNew ? signup : login} submit={isNew ? "Create account" : "Log in"} busy="One moment…">
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" autoComplete={isNew ? "new-password" : "current-password"} minLength={isNew ? 10 : undefined} required />
        {isNew && <small>At least 10 characters.</small>}</label>
    </ToolForm>
  );
}
