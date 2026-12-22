import { gradeListing, type Grade } from "./grade.ts";
import { median, relatedTags, type RelatedTag } from "./scoring.ts";
import type { Listing, Shop } from "./types.ts";

export type ShopReport = {
  shop: Shop;
  analysed: number;
  total: number; // listings that exist, which can be more than were analysed
  medianPrice: number | null;
  lowPrice: number | null;
  highPrice: number | null;
  estimatedRevenue: number | null;
  salesPerMonth: number | null;
  tags: RelatedTag[];
  listings: { id: number; title: string; url: string | null; favorites: number; views: number | null; price: number | null; letter: Grade["letter"]; score: number; fix: string | null }[];
};

export function shopReport(shop: Shop, listings: Listing[], total = shop.activeListings, now = Date.now() / 1000): ShopReport {
  const prices = listings.filter((l) => l.price !== null && l.currency === shop.currency).map((l) => l.price!);
  const mid = median(prices);
  const months = Math.max(1, (now - shop.createdAt) / (86_400 * 30.44));
  return {
    shop,
    analysed: listings.length,
    total,
    medianPrice: mid,
    lowPrice: prices.length ? Math.min(...prices) : null,
    highPrice: prices.length ? Math.max(...prices) : null,
    estimatedRevenue: mid === null ? null : Math.round(mid * shop.sold),
    salesPerMonth: Math.round(shop.sold / months),
    tags: relatedTags("", listings, 15),
    listings: listings
      .map((l) => {
        const g = gradeListing(l, [], now);
        return { id: l.id, title: l.title, url: l.url, favorites: l.favorites, views: l.views, price: l.price, letter: g.letter, score: g.score, fix: g.parts.find((p) => p.fixes.length)?.fixes[0] ?? null };
      })
      .sort((a, b) => b.favorites - a.favorites),
  };
}
