import { createClient } from "@libsql/client/web";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

type Value = string | number | null;
export type Row = Record<string, Value>;

/** The few calls the app needs, the same for a local file and a hosted Turso database. */
export type Db = {
  get(sql: string, ...args: Value[]): Promise<Row | undefined>;
  all(sql: string, ...args: Value[]): Promise<Row[]>;
  /** Returns how many rows changed. */
  run(sql: string, ...args: Value[]): Promise<number>;
  /** Runs every statement or none of them. */
  batch(statements: [sql: string, ...args: Value[]][]): Promise<void>;
};

const SCHEMA = `
  create table if not exists users (
    id integer primary key, email text not null unique, password text not null,
    plan text not null default 'free', created_at integer not null);
  create table if not exists sessions (
    token_hash text primary key, user_id integer not null references users(id) on delete cascade, expires_at integer not null);
  create table if not exists acceptances (
    user_id integer not null references users(id) on delete cascade, version text not null, accepted_at integer not null,
    primary key (user_id, version));
  create table if not exists login_failures (email text not null, at integer not null);
  create index if not exists login_failures_email on login_failures(email, at);
  create table if not exists usage (
    user_id integer not null references users(id) on delete cascade, tool text not null, day text not null, n integer not null,
    primary key (user_id, tool, day));
  create table if not exists saved_keywords (
    user_id integer not null references users(id) on delete cascade, keyword text not null,
    demand integer, difficulty integer not null, opportunity integer, total integer not null,
    live integer not null, saved_at integer not null, primary key (user_id, keyword));
  create table if not exists oauth_states (
    state_hash text primary key, user_id integer not null references users(id) on delete cascade,
    verifier text not null, expires_at integer not null);
  create table if not exists connected_shops (
    user_id integer not null references users(id) on delete cascade, shop_id integer not null, name text not null,
    access_token text not null, refresh_token text not null, expires_at integer not null,
    needs_reconnect integer not null default 0, connected_at integer not null, primary key (user_id, shop_id));
  create table if not exists ai_results (
    id integer primary key, user_id integer not null references users(id) on delete cascade, kind text not null,
    title text not null, blocks text not null, created_at integer not null);
  create index if not exists ai_results_user on ai_results(user_id, id);
  create table if not exists cache (key text primary key, value text not null, expires_at integer not null);
`;

/** A SQLite file through Node's built-in driver. Used on your own computer or a server with a disk. */
export function openFile(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const d = new DatabaseSync(path);
  d.exec("pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 5000;");
  d.exec(SCHEMA);
  return {
    get: async (sql, ...args) => d.prepare(sql).get(...args) as Row | undefined,
    all: async (sql, ...args) => d.prepare(sql).all(...args) as Row[],
    run: async (sql, ...args) => Number(d.prepare(sql).run(...args).changes),
    batch: async (statements) => {
      d.exec("begin immediate");
      try {
        for (const [sql, ...args] of statements) d.prepare(sql).run(...args);
        d.exec("commit");
      } catch (e) {
        d.exec("rollback");
        throw e;
      }
    },
  };
}

/** A hosted Turso database, for hosts that keep no files, such as Vercel. Do not rely on foreign keys here. */
export function openRemote(url: string, authToken?: string): Db {
  const c = createClient({ url, authToken });
  let ready: Promise<void> | undefined;
  // Creates the tables on first use. A failure is forgotten, so the next call tries again.
  const setup = () => (ready ??= c.batch(SCHEMA.split(";").map((s) => s.trim()).filter(Boolean), "write").then(() => {}, (e) => { ready = undefined; throw e; }));
  const exec = async (sql: string, args: Value[]) => { await setup(); return c.execute({ sql, args }); };
  // Server components can only pass on plain objects, so rows are copied out of the driver's own type.
  const plain = (r: { columns: string[]; rows: ArrayLike<unknown>[] }) =>
    r.rows.map((row) => Object.fromEntries(r.columns.map((name, i) => [name, row[i] as Value])));
  return {
    get: async (sql, ...args) => plain(await exec(sql, args))[0],
    all: async (sql, ...args) => plain(await exec(sql, args)),
    run: async (sql, ...args) => (await exec(sql, args)).rowsAffected,
    batch: async (statements) => { await setup(); await c.batch(statements.map(([sql, ...args]) => ({ sql, args })), "write"); },
  };
}

function open(): Db {
  const { TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, DATABASE_PATH, VERCEL } = process.env;
  if (TURSO_DATABASE_URL) return openRemote(TURSO_DATABASE_URL, TURSO_AUTH_TOKEN);
  if (VERCEL) throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN. Vercel does not keep files, so a local database would be lost.");
  return openFile(DATABASE_PATH || "./data/stallwise.db");
}

// Kept on globalThis so dev reloads reuse one connection.
const g = globalThis as { __db?: Db };
export const db = () => (g.__db ??= open());
