import { db } from "./db.ts";
import { EtsySource } from "./etsy.ts";
import { SampleSource } from "./sample.ts";
import type { MarketSource } from "./types.ts";

export const isLive = () => Boolean(process.env.ETSY_KEYSTRING && process.env.ETSY_SHARED_SECRET);

const g = globalThis as { __market?: MarketSource };
export const market = () =>
  (g.__market ??= isLive() ? new EtsySource(process.env.ETSY_KEYSTRING!, process.env.ETSY_SHARED_SECRET!) : new SampleSource());

// Etsy's terms forbid showing listing content more than 6 hours old. One hour stays well inside that.
const TTL = 3600;

export async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!market().live) return load();
  const now = Math.floor(Date.now() / 1000);
  await db().run("delete from cache where expires_at <= ?", now);
  const hit = await db().get("select value from cache where key = ?", key);
  if (hit) return JSON.parse(hit.value as string) as T;
  const value = await load();
  await db().run("insert or replace into cache values (?, ?, ?)", key, JSON.stringify(value), now + TTL);
  return value;
}
