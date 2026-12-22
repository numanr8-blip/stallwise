import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasAccepted } from "./accounts.ts";
import type { PlanId } from "./config.ts";
import { db } from "./db.ts";

const COOKIE = "session";
const DAYS = 30;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const now = () => Math.floor(Date.now() / 1000);

export type User = { id: number; email: string; plan: PlanId };

/** With SIGNUP_CODE set, only someone who knows it can create an account. */
export function signupAllowed(code: string) {
  const want = process.env.SIGNUP_CODE;
  if (!want && process.env.VERCEL) return false; // a public address with no code set stays closed
  return !want || timingSafeEqual(Buffer.from(sha(code)), Buffer.from(sha(want)));
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await db().run("delete from sessions where expires_at < ?", now());
  await db().run("insert into sessions values (?, ?, ?)", sha(token), userId, now() + DAYS * 86_400);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().run("delete from sessions where token_hash = ?", sha(token));
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await db().get(
    "select u.id, u.email, u.plan from sessions s join users u on u.id = s.user_id where s.token_hash = ? and s.expires_at > ?", sha(token), now(),
  );
  return row ? { id: row.id as number, email: row.email as string, plan: row.plan as PlanId } : null;
}

export async function requireUser(): Promise<User> {
  const user = (await currentUser()) ?? redirect("/login");
  if (!(await hasAccepted(db(), user.id))) redirect("/accept");
  return user;
}
