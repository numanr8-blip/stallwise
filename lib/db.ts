import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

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
  create table if not exists cache (key text primary key, value text not null, expires_at integer not null);
`;

export function openDb(path: string) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const d = new DatabaseSync(path);
  d.exec("pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 5000;");
  d.exec(SCHEMA);
  return d;
}

// Kept on globalThis so dev reloads reuse one connection.
const g = globalThis as { __db?: DatabaseSync };
export const db = () => (g.__db ??= openDb(process.env.DATABASE_PATH || "./data/stallwise.db"));
