import { TERMS_VERSION } from "./config.ts";
import type { Db } from "./db.ts";

export const hasAccepted = async (db: Db, userId: number) =>
  Boolean(await db.get("select 1 from acceptances where user_id = ? and version = ?", userId, TERMS_VERSION));

export async function acceptTerms(db: Db, userId: number) {
  await db.run("insert or ignore into acceptances values (?, ?, ?)", userId, TERMS_VERSION, Math.floor(Date.now() / 1000));
}

/** Names every table that holds a user's data, because a hosted database may not enforce the foreign keys that would cascade. */
export async function deleteAccount(db: Db, userId: number) {
  await db.batch([
    ["delete from login_failures where email = (select email from users where id = ?)", userId],
    ["delete from sessions where user_id = ?", userId],
    ["delete from acceptances where user_id = ?", userId],
    ["delete from usage where user_id = ?", userId],
    ["delete from saved_keywords where user_id = ?", userId],
    ["delete from ai_results where user_id = ?", userId],
    ["delete from oauth_states where user_id = ?", userId],
    ["delete from connected_shops where user_id = ?", userId],
    ["delete from users where id = ?", userId],
  ]);
}
