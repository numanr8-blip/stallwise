import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test, { beforeEach } from "node:test";
import { beginConnection, finishConnection, listShops, ownShopListings, removeShop, seal, unseal } from "../lib/shops.ts";
import { freshDb } from "./fresh.ts";

Object.assign(process.env, { ETSY_KEYSTRING: "key", ETSY_SHARED_SECRET: "secret", APP_URL: "https://app.test", TOKEN_KEY: "k".repeat(44) });

// A stand-in for Etsy, following its published schema and OAuth guide. Not the live service.
let calls: { url: URL; auth: string | null; body: URLSearchParams | null }[];
let refreshes: number, refreshError: string | null, valid: Set<string>, shopId: number | null, listingCount: number;

beforeEach(() => { calls = []; refreshes = 0; refreshError = null; valid = new Set(["7.first"]); shopId = 55; listingCount = 2; });

const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: URL | string | Request, init: RequestInit = {}) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (!url.hostname.endsWith("etsy.com")) return realFetch(input, init); // a hosted test database
  const body = (init.body as URLSearchParams | undefined) ?? null;
  const auth = new Headers(init.headers).get("authorization");
  calls.push({ url, auth, body });
  if (url.pathname.endsWith("/oauth/token")) {
    if (body!.get("grant_type") === "authorization_code") return Response.json({ access_token: "7.first", refresh_token: "7.r0", expires_in: 3600 });
    await new Promise((r) => setTimeout(r, 60));
    if (refreshError) return Response.json({ error: refreshError }, { status: 400 });
    const token = `7.new${++refreshes}`;
    valid.add(token);
    return Response.json({ access_token: token, refresh_token: `7.r${refreshes}`, expires_in: 3600 });
  }
  if (url.pathname.endsWith("/shops/55")) return Response.json({ shop_id: 55, shop_name: "OakAndCo", transaction_sold_count: 9, listing_active_count: 2, created_timestamp: 1, currency_code: "USD", url: "u" });
  if (!valid.has(auth?.replace("Bearer ", "") ?? "")) return Response.json({ error: "invalid_token" }, { status: 401 });
  if (url.pathname.endsWith("/users/me")) return Response.json({ user_id: 7, shop_id: shopId });
  const offset = Number(url.searchParams.get("offset"));
  return Response.json({ count: listingCount, results: Array.from({ length: Math.min(100, listingCount - offset) }, (_, i) => ({
    listing_id: offset + i, title: "Oak shelf", description: "", tags: [], price: null, num_favorers: 0, original_creation_timestamp: 1, updated_timestamp: 1, images: [], videos: [], url: "u" })) });
}) as typeof fetch;

const FREE = { id: 1, plan: "free" as const };
async function setup() {
  const db = await freshDb();
  await db.run("insert into users values (1,'a@b.co','x','free',0), (2,'c@d.co','x','free',0)");
  return db;
}
const stateOf = (url: string) => new URL(url).searchParams.get("state")!;
async function connected() {
  const db = await setup();
  await finishConnection(db, FREE, stateOf(await beginConnection(db, 1)), "code");
  return db;
}

test("the Etsy link is read only and its PKCE challenge matches the verifier sent later", async () => {
  const db = await setup();
  const q = new URL(await beginConnection(db, 1)).searchParams;
  assert.equal(q.get("scope"), "shops_r listings_r");
  assert.equal(q.get("redirect_uri"), "https://app.test/etsy/callback");
  assert.equal(await finishConnection(db, FREE, q.get("state")!, "code"), "OakAndCo");
  const sent = calls[0]!.body!;
  assert.equal(createHash("sha256").update(sent.get("code_verifier")!).digest("base64url"), q.get("code_challenge"));
  assert.equal(sent.get("redirect_uri"), q.get("redirect_uri"));
});

test("state works once, only for the user who started, and not after it expires", async () => {
  const db = await setup();
  const s = stateOf(await beginConnection(db, 1));
  await assert.rejects(finishConnection(db, { ...FREE, id: 2 }, s, "c"), /expired/);
  await finishConnection(db, FREE, s, "c");
  await assert.rejects(finishConnection(db, FREE, s, "c"), /expired/);
  const old = stateOf(await beginConnection(db, 1));
  await db.run("update oauth_states set expires_at = 1");
  await assert.rejects(finishConnection(db, FREE, old, "c"), /expired/);
  assert.equal((await listShops(db, 2)).length, 0);
});

test("tokens are encrypted, tied to their row, and tamper-evident", async () => {
  const db = await connected();
  const row = (await db.get("select * from connected_shops"))!;
  assert.ok(!JSON.stringify(row).includes("7.first") && !JSON.stringify(row).includes("7.r0"));
  assert.equal(unseal(row.access_token as string, "1:55"), "7.first");
  assert.throws(() => unseal(row.access_token as string, "2:55"));
  const b = Buffer.from(seal("x", "o"), "base64");
  b[b.length - 1]! ^= 1;
  assert.throws(() => unseal(b.toString("base64"), "o"));
});

test("an account without a shop, and a full plan, are refused", async () => {
  const db = await setup();
  shopId = null;
  await assert.rejects(finishConnection(db, FREE, stateOf(await beginConnection(db, 1)), "c"), /no-shop/);
  shopId = 55;
  await db.run("insert into connected_shops values (1,1,'a','','',0,0,0), (1,2,'b','','',0,0,0)");
  await assert.rejects(finishConnection(db, FREE, stateOf(await beginConnection(db, 1)), "c"), /limit/);
});

test("own listings use the seller's token, the chosen state, and every page", async () => {
  const db = await connected();
  listingCount = 230;
  const r = await ownShopListings(db, 1, 55, "draft");
  assert.deepEqual([r.total, r.listings.length, new Set(r.listings.map((l) => l.id)).size], [230, 230, 230]);
  const c = calls.filter((x) => x.url.pathname.endsWith("/listings"));
  assert.deepEqual(c.map((x) => x.url.searchParams.get("offset")), ["0", "100", "200"]);
  assert.ok(c.every((x) => x.auth === "Bearer 7.first" && x.url.searchParams.get("state") === "draft"));
});

test("an expired token is refreshed once, even for parallel requests, and the new pair is stored", async () => {
  const db = await connected();
  await db.run("update connected_shops set expires_at = 1");
  await Promise.all([1, 2, 3].map(() => ownShopListings(db, 1, 55, "active")));
  assert.equal(refreshes, 1);
  const row = (await db.get("select * from connected_shops"))!;
  assert.equal(unseal(row.refresh_token as string, "1:55"), "7.r1");
});

test("a token withdrawn early is refreshed and retried", async () => {
  const db = await connected();
  valid.clear();
  assert.equal((await ownShopListings(db, 1, 55, "active")).listings.length, 2);
  assert.equal(refreshes, 1);
});

test("only a dead sign-in asks for reconnection, not a temporary error", async () => {
  const db = await connected();
  await db.run("update connected_shops set expires_at = 1");
  refreshError = "server_error";
  await assert.rejects(ownShopListings(db, 1, 55, "active"), /Try again/);
  assert.equal((await listShops(db, 1))[0]!.needsReconnect, false);
  refreshError = "invalid_grant";
  await assert.rejects(ownShopListings(db, 1, 55, "active"), /Connect it again/);
  assert.equal((await listShops(db, 1))[0]!.needsReconnect, true);
});

test("one user cannot read or remove another user's shop", async () => {
  const db = await connected();
  await assert.rejects(ownShopListings(db, 2, 55, "active"), /not connected/);
  await removeShop(db, 2, 55);
  assert.equal((await listShops(db, 1)).length, 1);
  await removeShop(db, 1, 55);
  assert.equal((await listShops(db, 1)).length, 0);
});

test("a refresh that loses to another server uses that server's token instead of dropping the shop", async () => {
  const db = await connected();
  await db.run("update connected_shops set expires_at = 1");
  refreshError = "invalid_grant";
  const work = ownShopListings(db, 1, 55, "active");
  while (!calls.some((c) => c.body?.get("grant_type") === "refresh_token")) await new Promise((r) => setTimeout(r, 1));
  await db.run("update connected_shops set access_token = ?, refresh_token = ?, expires_at = 9999999999", seal("7.first", "1:55"), seal("7.other", "1:55"));
  assert.equal((await work).listings.length, 2);
  assert.equal((await listShops(db, 1))[0]!.needsReconnect, false);
});
