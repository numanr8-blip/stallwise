import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { PLANS, type PlanId } from "./config.ts";
import type { Db } from "./db.ts";
import { EtsySource, type ListingState } from "./etsy.ts";
import { ReconnectError, UserError } from "./types.ts";

const AUTHORIZE = "https://www.etsy.com/oauth/connect";
const TOKEN = "https://api.etsy.com/v3/public/oauth/token";
export const SCOPES = "shops_r listings_r"; // read only, the least that shows a seller their own listings

/** Why a connection did not finish. The My shops page has the wording for each reason. */
export class ConnectError extends Error {
  reason: "expired" | "no-shop" | "limit";
  constructor(reason: ConnectError["reason"]) { super(reason); this.reason = reason; }
}

const now = () => Math.floor(Date.now() / 1000);
const sha = (s: string) => createHash("sha256").update(s).digest();
/** The app's public address. Render and Vercel supply theirs, so APP_URL is only for other hosts or a custom domain. */
export const appUrl = () => process.env.APP_URL || process.env.RENDER_EXTERNAL_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
const callback = () => `${appUrl()}/etsy/callback`;

export const connectionReady = () =>
  Boolean(process.env.ETSY_KEYSTRING && process.env.ETSY_SHARED_SECRET && appUrl() && (process.env.TOKEN_KEY?.length ?? 0) >= 32);

// --- Tokens at rest. `owner` ties each value to its row, so one cannot be copied to another. ---

export function seal(text: string, owner: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", sha(process.env.TOKEN_KEY!), iv).setAAD(Buffer.from(owner));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}

export function unseal(sealed: string, owner: string) {
  const b = Buffer.from(sealed, "base64");
  const d = createDecipheriv("aes-256-gcm", sha(process.env.TOKEN_KEY!), b.subarray(0, 12), { authTagLength: 16 })
    .setAAD(Buffer.from(owner)).setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}

// --- OAuth ---

/** Records a single-use state for this user and returns the Etsy page to send them to. */
export async function beginConnection(db: Db, userId: number): Promise<string> {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  await db.run("delete from oauth_states where expires_at < ?", now());
  await db.run("insert into oauth_states values (?, ?, ?, ?)", sha(state).toString("hex"), userId, verifier, now() + 600);
  return `${AUTHORIZE}?${new URLSearchParams({
    response_type: "code", client_id: process.env.ETSY_KEYSTRING!, redirect_uri: callback(), scope: SCOPES,
    state, code_challenge: sha(verifier).toString("base64url"), code_challenge_method: "S256",
  })}`;
}

type Tokens = { access_token: string; refresh_token: string; expires_in: number };

async function requestTokens(params: Record<string, string>): Promise<Tokens> {
  let res: Response;
  try {
    res = await fetch(TOKEN, {
      method: "POST", body: new URLSearchParams({ client_id: process.env.ETSY_KEYSTRING!, ...params }),
      signal: AbortSignal.timeout(15_000), cache: "no-store",
    });
  } catch (e) {
    console.error("Etsy token request failed", e);
    throw new UserError("Could not reach Etsy. Try again in a minute.");
  }
  if (res.ok) return (await res.json()) as Tokens;
  const { error } = (await res.json().catch(() => ({}))) as { error?: string };
  console.error("Etsy token error", res.status, error);
  if (error === "invalid_grant") throw new ReconnectError();
  throw new UserError("Etsy did not accept the sign-in. Try again in a minute.");
}

const etsy = () => new EtsySource(process.env.ETSY_KEYSTRING!, process.env.ETSY_SHARED_SECRET!);
const owner = (userId: number, shopId: number) => `${userId}:${shopId}`;

/** Finishes a connection. Returns the shop's name. */
export async function finishConnection(db: Db, user: { id: number; plan: PlanId }, state: string, code: string): Promise<string> {
  // Deleting and reading in one step makes the state single use.
  const row = await db.get("delete from oauth_states where state_hash = ? and user_id = ? and expires_at >= ? returning verifier", sha(state).toString("hex"), user.id, now());
  if (!row) throw new ConnectError("expired");
  const t = await requestTokens({ grant_type: "authorization_code", redirect_uri: callback(), code, code_verifier: row.verifier as string });
  const shop = await etsy().ownShop(t.access_token);
  if (!shop) throw new ConnectError("no-shop");

  const max = PLANS[user.plan].shops;
  const others = (await db.get("select count(*) n from connected_shops where user_id = ? and shop_id <> ?", user.id, shop.id))!.n as number;
  if (others >= max) throw new ConnectError("limit");

  const o = owner(user.id, shop.id);
  await db.run("insert or replace into connected_shops values (?, ?, ?, ?, ?, ?, 0, ?)",
    user.id, shop.id, shop.name, seal(t.access_token, o), seal(t.refresh_token, o), now() + t.expires_in, now());
  return shop.name;
}

// Etsy issues a new refresh token each time, so two refreshes at once could strand the shop.
const refreshing = new Map<string, Promise<string>>();

async function accessToken(db: Db, userId: number, shopId: number, force = false): Promise<string> {
  const row = await db.get("select * from connected_shops where user_id = ? and shop_id = ?", userId, shopId);
  if (!row) throw new UserError("That shop is not connected.");
  if (row.needs_reconnect) throw new ReconnectError();
  const o = owner(userId, shopId);
  const flag = () => db.run("update connected_shops set needs_reconnect = 1 where user_id = ? and shop_id = ?", userId, shopId);
  let access: string, refresh: string;
  try {
    access = unseal(row.access_token as string, o);
    refresh = unseal(row.refresh_token as string, o);
  } catch {
    await flag(); // TOKEN_KEY changed
    throw new ReconnectError();
  }
  if (!force && (row.expires_at as number) > now() + 120) return access;

  const running = refreshing.get(o);
  if (running) return running;
  const job = (async () => {
    try {
      const t = await requestTokens({ grant_type: "refresh_token", refresh_token: refresh });
      await db.run("update connected_shops set access_token = ?, refresh_token = ?, expires_at = ? where user_id = ? and shop_id = ?",
        seal(t.access_token, o), seal(t.refresh_token, o), now() + t.expires_in, userId, shopId);
      return t.access_token;
    } catch (e) {
      if (e instanceof ReconnectError) {
        // Another server may have refreshed first, which makes our copy of the refresh token stale.
        const latest = await db.get("select access_token, refresh_token from connected_shops where user_id = ? and shop_id = ?", userId, shopId);
        if (latest && latest.refresh_token !== row.refresh_token) return unseal(latest.access_token as string, o);
        await flag();
      }
      throw e;
    } finally {
      refreshing.delete(o);
    }
  })();
  refreshing.set(o, job);
  return job;
}

export async function ownShopListings(db: Db, userId: number, shopId: number, state: ListingState) {
  const load = async (token: string) => {
    const shop = await etsy().ownShop(token);
    if (!shop || shop.id !== shopId) throw new ReconnectError();
    return { shop, ...(await etsy().ownListings(token, shopId, state)) };
  };
  try {
    return await load(await accessToken(db, userId, shopId));
  } catch (e) {
    if (!(e instanceof ReconnectError)) throw e;
    // The access token may have been withdrawn early. Refreshing settles whether the connection still works.
    return load(await accessToken(db, userId, shopId, true));
  }
}

export type ConnectedShop = { id: number; name: string; needsReconnect: boolean; connectedAt: number };

export const listShops = async (db: Db, userId: number): Promise<ConnectedShop[]> =>
  (await db.all("select shop_id, name, needs_reconnect, connected_at from connected_shops where user_id = ? order by name", userId))
    .map((r) => ({ id: r.shop_id as number, name: r.name as string, needsReconnect: Boolean(r.needs_reconnect), connectedAt: r.connected_at as number }));

export const removeShop = (db: Db, userId: number, shopId: number) =>
  db.run("delete from connected_shops where user_id = ? and shop_id = ?", userId, shopId);
