import assert from "node:assert/strict";
import test from "node:test";
import { cleanKeywords, MAX_BULK, toCsv } from "../lib/bulk.ts";
import { shopNames, STYLES, type Style } from "../lib/names.ts";
import { shopPolicy, type PolicyInput } from "../lib/policy.ts";

test("bulk clean-up tidies, removes repeats and flags near repeats and long tags", () => {
  const r = cleanKeywords("  Walnut  Watch Stand!, mom gift\ngift mom;mom gifts\tMOM GIFT\n\n-\npersonalised walnut watch stand");
  assert.deepEqual(r.rows.map((x) => x.keyword), ["walnut watch stand", "mom gift", "gift mom", "mom gifts", "personalised walnut watch stand"]);
  assert.equal(r.duplicates, 1);
  assert.deepEqual(r.rows.map((x) => x.similarTo), [null, null, "mom gift", "mom gift", null]);
  assert.deepEqual(r.rows.map((x) => x.fits), [true, true, true, true, false]);
});

test("a tag of exactly 20 characters fits and 21 does not", () => {
  assert.deepEqual(cleanKeywords(`${"a".repeat(20)},${"b".repeat(21)}`).rows.map((r) => r.fits), [true, false]);
});

test("bulk keeps non-English letters and caps the list", () => {
  assert.equal(cleanKeywords("café décor").rows[0]!.keyword, "café décor");
  assert.equal(cleanKeywords("हस्तनिर्मित उपहार").rows[0]!.keyword, "हस्तनिर्मित उपहार");
  const r = cleanKeywords(Array.from({ length: MAX_BULK + 3 }, (_, i) => `word ${i}`).join("\n"));
  assert.deepEqual([r.rows.length, r.cut], [MAX_BULK, 3]);
});

test("CSV cannot start a formula, and sample scores stay labelled", () => {
  const { rows } = cleanKeywords("=cmd|x, -1+2, @sum, oak shelf");
  assert.ok(rows.every((r) => /^[\p{L}\p{N}]/u.test(r.keyword)));
  const csv = toCsv(rows, { "oak shelf": { opportunity: 5, demand: null, difficulty: 7, total: 9 } }, true);
  assert.match(csv, /oak shelf,9,yes,,5,,7,9,Sample data/);
  assert.ok(new Set(csv.split("\r\n").map((l) => l.split(",").length)).size === 1);
});

test("every shop name fits Etsy's format, is unique and avoids Etsy's own name", () => {
  for (const style of Object.keys(STYLES) as Style[])
    for (const [sells, own] of [["ceramic mugs, bowls", "Sára"], ["etsy personalised jewellery", ""], ["fern", "O'Neil"], ["", "Jo"]] as const) {
      const names = shopNames(sells, own, style);
      assert.ok(names.length >= 6, `${style} ${sells} ${own}: ${names.length}`);
      assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length);
      for (const n of names) { assert.match(n, /^[A-Za-z0-9]{4,20}$/); assert.doesNotMatch(n, /etsy|(fern)\1/i); }
    }
  assert.deepEqual(shopNames("", "", "warm"), []);
});

test("the shop policy says only what was ticked", () => {
  const base: PolicyInput = { shop: "OakNook", seller: "Sam", email: "s@example.com", country: "India", years: 1, sharing: [], custom: false, newsletter: false, europe: false, date: "2026-12-22" };
  const plain = shopPolicy(base);
  assert.match(plain, /I do not send marketing emails/);
  assert.match(plain, /for 1 year,/);
  assert.doesNotMatch(plain, /photos|Delivery companies|United Kingdom|consent|undefined/);
  const full = shopPolicy({ ...base, sharing: ["delivery", "production"], custom: true, newsletter: true, europe: true });
  for (const s of [/photos/, /Delivery companies/, /production partner/, /United Kingdom/, /withdraw any consent/]) assert.match(full, s);
  assert.doesNotMatch(full, /do not send marketing|accountant/);
});
