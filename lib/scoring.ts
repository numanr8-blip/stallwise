import type { Listing, SearchResult } from "./types.ts";

const DAY = 86_400;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

const ageDays = (l: Listing, now: number) => Math.max(1, (now - l.createdAt) / DAY);
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

// Log scale: `full` per day (or more) scores 100.
const logScore = (perDay: number, full: number) => (Math.log1p(perDay) / Math.log1p(full)) * 100;

/** Attention the ranking listings get, from views and favourites per day. Not search volume. */
export function demandScore(listings: Listing[], now: number): number | null {
  if (!listings.length) return null;
  const favs = mean(listings.map((l) => Math.min(100, logScore(l.favorites / ageDays(l, now), 3))));
  // Etsy reports 0 both for "no views" and "not tabulated", so zeros are left out.
  const viewed = listings.filter((l) => l.views);
  if (viewed.length < 5) return clamp(favs);
  const views = mean(viewed.map((l) => Math.min(100, logScore(l.views! / ageDays(l, now), 40))));
  return clamp(views * 0.7 + favs * 0.3);
}

/** How hard it is to break in: number of competitors, plus how old the ranking listings are. */
export function difficultyScore(total: number, listings: Listing[], now: number): number {
  const crowd = Math.min(100, (Math.log10(total + 1) / 6) * 100); // 1M listings = 100
  if (!listings.length) return clamp(crowd);
  const established = listings.filter((l) => ageDays(l, now) > 180).length / listings.length;
  return clamp(crowd * 0.7 + established * 100 * 0.3);
}

export type RelatedTag = { tag: string; uses: number };

export function relatedTags(keyword: string, listings: Listing[], limit = 20): RelatedTag[] {
  const self = keyword.trim().toLowerCase();
  const uses = new Map<string, number>();
  for (const l of listings)
    for (const t of new Set(l.tags.map((t) => t.trim().toLowerCase())))
      if (t && t !== self) uses.set(t, (uses.get(t) ?? 0) + 1);
  return [...uses]
    .map(([tag, n]) => ({ tag, uses: n }))
    .sort((a, b) => b.uses - a.uses || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

export type KeywordReport = {
  keyword: string;
  total: number;
  sample: number;
  demand: number | null;
  difficulty: number;
  opportunity: number | null;
  confidence: "Low" | "Medium" | "High";
  usedViews: boolean;
  medianPrice: number | null;
  currency: string | null;
  related: RelatedTag[];
  top: { title: string; favorites: number; price: number | null; currency: string; url: string | null }[];
};

export function keywordReport(keyword: string, r: SearchResult, now = Date.now() / 1000): KeywordReport {
  const demand = demandScore(r.listings, now);
  const difficulty = difficultyScore(r.total, r.listings, now);
  const n = r.listings.length;
  // Prices in different currencies cannot share a median; use the most common one.
  const byCurrency = Object.groupBy(r.listings.filter((l) => l.price !== null), (l) => l.currency);
  const [currency, priced] =
    Object.entries(byCurrency).sort((a, b) => b[1]!.length - a[1]!.length)[0] ?? [null, []];
  return {
    keyword,
    total: r.total,
    sample: n,
    demand,
    difficulty,
    opportunity: demand === null ? null : clamp(demand * 0.6 + (100 - difficulty) * 0.4),
    confidence: n < 20 ? "Low" : n < 60 ? "Medium" : "High",
    usedViews: r.listings.filter((l) => l.views).length >= 5,
    medianPrice: median(priced!.map((l) => l.price!)),
    currency,
    related: relatedTags(keyword, r.listings),
    top: [...r.listings]
      .sort((a, b) => b.favorites - a.favorites)
      .slice(0, 5)
      .map(({ title, favorites, price, currency, url }) => ({ title, favorites, price, currency, url })),
  };
}
