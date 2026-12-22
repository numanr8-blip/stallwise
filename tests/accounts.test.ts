import assert from "node:assert/strict";
import test from "node:test";
import { acceptTerms, deleteAccount, hasAccepted } from "../lib/accounts.ts";
import { freshDb } from "./fresh.ts";

const setup = async () => {
  const db = await freshDb();
  await db.run("insert into users values (1,'a@b.co','x','free',0), (2,'c@d.co','x','free',0)");
  return db;
};

test("acceptance is per version, and an old version does not count", async () => {
  const db = await setup();
  await db.run("insert into acceptances values (1,'2000-01-01',0)");
  assert.equal(await hasAccepted(db, 1), false);
  await acceptTerms(db, 1);
  await acceptTerms(db, 1);
  assert.equal(await hasAccepted(db, 1), true);
  assert.equal(await hasAccepted(db, 2), false);
});

// Fails if someone adds a table with user data that deletion misses, since the privacy policy promises it is gone.
test("deleting an account removes that user's rows from every table and nobody else's", async () => {
  const db = await setup();
  try { await db.run("pragma foreign_keys = off"); } catch { /* some hosts refuse this; deletion must not need the keys either way */ }
  for (const id of [1, 2]) {
    await acceptTerms(db, id);
    await db.batch([[`insert into sessions values ('s${id}',${id},0)`], [`insert into usage values (${id},'shop','d',1)`],
      [`insert into saved_keywords values (${id},'k',1,1,1,1,0,0)`], [`insert into ai_results (user_id, kind, title, blocks, created_at) values (${id},'niches','t','[]',0)`], [`insert into oauth_states values ('o${id}',${id},'v',0)`],
      [`insert into connected_shops values (${id},5,'n','a','r',0,0,0)`], [`insert into login_failures select email, 0 from users where id = ${id}`]]);
  }
  await deleteAccount(db, 1);
  const tables = (await db.all("select name from sqlite_master where type = 'table' and name <> 'cache' and name not like 'sqlite%'")).map((t) => t.name as string);
  assert.ok(tables.length >= 8);
  for (const t of tables) assert.equal((await db.get(`select count(*) n from ${t}`))!.n, 1, t);
  assert.equal((await db.get("select id from users"))!.id, 2);
});
