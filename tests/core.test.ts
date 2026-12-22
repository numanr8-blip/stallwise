import assert from "node:assert/strict";
import test from "node:test";
import { freshDb } from "./fresh.ts";
import { PLANS } from "../lib/config.ts";
import { EtsySource } from "../lib/etsy.ts";
import { DEFAULT_FEES, profit } from "../lib/fees.ts";
import { gradeListing } from "../lib/grade.ts";
import { checkPassword, hashPassword } from "../lib/password.ts";
import { SampleSource } from "../lib/sample.ts";
import { demandScore, difficultyScore, keywordReport } from "../lib/scoring.ts";
import { cleanTags, listingId, shopName } from "../lib/tags.ts";
import type { Listing } from "../lib/types.ts";
import { metered, usedToday } from "../lib/usage.ts";

const NOW = 1_800_000_000;
const listing = (o: Partial<Listing> = {}): Listing => ({
  id: 1, title: "t", description: "", tags: [], price: 10, currency: "USD", views: 100, favorites: 5,
  createdAt: NOW - 100 * 86_400, updatedAt: NOW, images: 5, hasVideo: false, url: null, ...o,
});
const many = (n: number, o: Partial<Listing>) => Array.from({ length: n }, () => listing(o));

test("demand rises with views and is null without listings", () => {
  assert.equal(demandScore([], NOW), null);
  assert.ok(demandScore(many(10, { views: 5000 }), NOW)! > demandScore(many(10, { views: 50 }), NOW)!);
});

test("untabulated views (0) do not drag demand down", () => {
  const seen = many(10, { views: 2000 });
  assert.equal(demandScore([...seen, ...many(10, { views: 0 })], NOW), demandScore(seen, NOW));
});

test("difficulty rises with competitors and with older listings", () => {
  const young = many(10, {}), old = many(10, { createdAt: NOW - 900 * 86_400 });
  assert.ok(difficultyScore(100_000, young, NOW) > difficultyScore(100, young, NOW));
  assert.ok(difficultyScore(1000, old, NOW) > difficultyScore(1000, young, NOW));
  assert.ok(difficultyScore(1e9, old, NOW) <= 100);
});

test("median price never mixes currencies", () => {
  const r = keywordReport("x", { total: 5, listings: [...many(3, { price: 10 }), ...many(2, { price: 9000, currency: "JPY" })] }, NOW);
  assert.deepEqual([r.medianPrice, r.currency], [10, "USD"]);
});

const GOOD = {
  title: "Walnut watch stand for three watches",
  description: "This walnut watch stand holds three watches.\n\n" + "Solid wood with a soft lining and felt feet. ".repeat(18),
  tags: Array.from({ length: 13 }, (_, i) => `watch stand ${i}`), images: 9, hasVideo: true, updatedAt: NOW,
};

test("grades: strong listing gets A, empty one F", () => {
  assert.equal(gradeListing(GOOD, [], NOW).letter, "A");
  assert.equal(gradeListing({ title: "mug", description: "", tags: [], images: 1, hasVideo: false }, [], NOW).letter, "F");
});

test("price is graded only with ten comparable prices", () => {
  assert.ok(gradeListing({ ...GOOD, price: 10 }, [10], NOW).skipped.includes("Price"));
  assert.ok(!gradeListing({ ...GOOD, price: 10 }, Array(10).fill(10), NOW).skipped.includes("Price"));
});

test("tags over 20 characters earn nothing and are called out", () => {
  const g = gradeListing({ ...GOOD, tags: ["a very long tag that etsy rejects"] }, [], NOW);
  const tags = g.parts.find((p) => p.name === "Tags")!;
  assert.equal(tags.score, 0);
  assert.ok(tags.fixes.some((f) => f.startsWith("Cut to 20")));
});

test("cleanTags enforces Etsy limits", () => {
  assert.deepEqual(cleanTags(["Oak Shelf!", "oak shelf", "x".repeat(21), " "]), ["oak shelf"]);
  assert.equal(cleanTags(Array.from({ length: 20 }, (_, i) => `t${i}`)).length, 13);
});

test("link parsing", () => {
  assert.equal(listingId("https://www.etsy.com/uk/listing/1234567890/mug?x=99999999"), 1234567890);
  assert.equal(listingId("hello"), null);
  assert.equal(shopName("https://www.etsy.com/shop/OakAndCo?ref=1"), "OakAndCo");
  assert.equal(shopName("https://oakandco.etsy.com"), "oakandco");
  assert.equal(shopName("https://www.etsy.com/"), null);
});

test("profit, and selling at break-even nets zero", () => {
  const base = { ...DEFAULT_FEES, price: 30, shippingCharged: 5, itemCost: 8, shippingCost: 5 };
  const p = profit(base);
  // 35 - (0.20 + 2.275 + 1.05 + 0.25) - 13
  assert.ok(Math.abs(p.net - 18.225) < 1e-9);
  assert.ok(Math.abs(profit({ ...base, price: p.breakEven! }).net) < 1e-9);
});

test("metering stops at the limit, holds under parallel calls, refunds failures", async () => {
  const db = await freshDb();
  await db.run("insert into users values (1, 'a@b.co', 'x', 'free', 0)");
  const user = { id: 1, plan: "free" as const }, limit = PLANS.free.limits.shop;
  await assert.rejects(metered(db, user, "shop", async () => { throw new Error("boom"); }), /boom/);
  assert.equal(await usedToday(db, 1, "shop"), 0);
  const r = await Promise.allSettled(Array.from({ length: limit + 3 }, () => metered(db, user, "shop", async () => 1)));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, limit);
  assert.equal(await usedToday(db, 1, "shop"), limit);
});

test("passwords", async () => {
  const h = await hashPassword("correct horse");
  assert.ok(await checkPassword("correct horse", h));
  assert.ok(!(await checkPassword("wrong", h)));
});

test("sample data is repeatable", async () => {
  const s = new SampleSource();
  const a = await s.search("oak shelf"), b = await s.search("oak shelf");
  assert.equal(a.total, b.total);
  assert.deepEqual(a.listings.map((l) => l.title), b.listings.map((l) => l.title));
});

// Responses follow Etsy's published OpenAPI schema. They are not recordings of the live API.
const raw = (id: number) => ({
  listing_id: id, title: "Mug &amp; saucer", description: "d", tags: ["mug"], price: { amount: 1250, divisor: 100, currency_code: "GBP" },
  num_favorers: 3, original_creation_timestamp: 1, updated_timestamp: 2, url: "https://www.etsy.com/listing/1",
});

test("Etsy search sends the key and fills in views from the batch call", async () => {
  const urls: URL[] = [];
  const fake = (async (u: URL, init: RequestInit) => {
    urls.push(u);
    assert.equal((init.headers as Record<string, string>)["x-api-key"], "key:secret");
    return Response.json(u.pathname.endsWith("/batch")
      ? { results: [{ ...raw(2), views: 70, images: [{}, {}], videos: [] }] }
      : { count: 900, results: [raw(1), raw(2)] });
  }) as typeof fetch;
  const r = await new EtsySource("key", "secret", fake).search("mug");
  assert.equal(r.total, 900);
  assert.deepEqual(r.listings.map((l) => [l.id, l.views, l.images]), [[1, null, null], [2, 70, 2]]);
  assert.equal(r.listings[0]!.title, "Mug & saucer");
  assert.equal(r.listings[0]!.price, 12.5);
  assert.equal(urls[1]!.searchParams.get("listing_ids"), "1,2");
});

test("Etsy 429: retries a short wait, gives up on a long one", async () => {
  let n = 0;
  const short = (async () => (n++ ? Response.json(raw(1)) : new Response("", { status: 429, headers: { "retry-after": "0" } }))) as typeof fetch;
  assert.equal((await new EtsySource("k", "s", short).listing(1)).id, 1);
  const long = (async () => new Response("", { status: 429, headers: { "retry-after": "4000" } })) as typeof fetch;
  await assert.rejects(new EtsySource("k", "s", long).listing(1), /limit has been reached/);
});
