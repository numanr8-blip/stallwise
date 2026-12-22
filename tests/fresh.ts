import { type Db, openFile, openRemote } from "../lib/db.ts";

/** An empty database. Set TEST_DATABASE_URL to a throwaway libSQL server to run the tests against that. It is wiped. */
export async function freshDb(): Promise<Db> {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return openFile(":memory:");
  const db = openRemote(url);
  const tables = await db.all("select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '\\_%' escape '\\'");
  await db.batch(["login_failures", "users"].flatMap((last) => tables.filter((t) => (t.name === "users") === (last === "users")).map((t): [string] => [`delete from ${t.name}`])));
  return db;
}
