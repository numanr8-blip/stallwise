import type { DatabaseSync } from "node:sqlite";
import { TERMS_VERSION } from "./config.ts";

export const hasAccepted = (db: DatabaseSync, userId: number) =>
  Boolean(db.prepare("select 1 from acceptances where user_id = ? and version = ?").get(userId, TERMS_VERSION));

export function acceptTerms(db: DatabaseSync, userId: number) {
  db.prepare("insert or ignore into acceptances values (?, ?, ?)").run(userId, TERMS_VERSION, Math.floor(Date.now() / 1000));
}

/** Every table holding a user's data cascades from users, except login_failures, which is keyed by email. */
export function deleteAccount(db: DatabaseSync, userId: number) {
  db.prepare("delete from login_failures where email = (select email from users where id = ?)").run(userId);
  db.prepare("delete from users where id = ?").run(userId);
}
