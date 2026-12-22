import assert from "node:assert/strict";
import test from "node:test";
import { acceptTerms, deleteAccount, hasAccepted } from "../lib/accounts.ts";
import { openDb } from "../lib/db.ts";

const setup = () => {
  const db = openDb(":memory:");
  db.exec("insert into users values (1,'a@b.co','x','free',0), (2,'c@d.co','x','free',0)");
  return db;
};

test("acceptance is per version, and an old version does not count", () => {
  const db = setup();
  db.exec("insert into acceptances values (1,'2000-01-01',0)");
  assert.equal(hasAccepted(db, 1), false);
  acceptTerms(db, 1);
  acceptTerms(db, 1);
  assert.equal(hasAccepted(db, 1), true);
  assert.equal(hasAccepted(db, 2), false);
});

// Fails if someone adds a table with user data that deletion misses, since the privacy policy promises it is gone.
test("deleting an account removes that user's rows from every table and nobody else's", () => {
  const db = setup();
  for (const id of [1, 2]) {
    acceptTerms(db, id);
    db.exec(`insert into sessions values ('s${id}',${id},0); insert into usage values (${id},'shop','d',1);
      insert into saved_keywords values (${id},'k',1,1,1,1,0,0); insert into oauth_states values ('o${id}',${id},'v',0);
      insert into connected_shops values (${id},5,'n','a','r',0,0,0); insert into login_failures select email, 0 from users where id = ${id}`);
  }
  deleteAccount(db, 1);
  const tables = db.prepare("select name from sqlite_master where type = 'table' and name <> 'cache'").all().map((t) => t.name as string);
  assert.ok(tables.length >= 8);
  for (const t of tables) assert.equal(db.prepare(`select count(*) n from ${t}`).get()!.n, 1, t);
  assert.equal(db.prepare("select id from users").get()!.id, 2);
});
