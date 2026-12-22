import { ReconnectError, UserError, type Listing, type MarketSource, type SearchResult, type Shop } from "./types.ts";

const BASE = "https://openapi.etsy.com/v3/application";
const GAP_MS = 250; // at most 4 requests a second from this process

export const LISTING_STATES = ["active", "draft", "inactive", "expired", "sold_out"] as const;
export type ListingState = (typeof LISTING_STATES)[number];

type Money = { amount: number; divisor: number; currency_code: string } | null;
type RawListing = {
  listing_id: number; title: string; description: string | null; tags: string[] | null;
  price: Money; views?: number; num_favorers: number;
  original_creation_timestamp: number; updated_timestamp: number;
  images?: unknown[] | null; videos?: unknown[] | null; url: string;
};
type RawShop = {
  shop_id: number; shop_name: string; transaction_sold_count: number; num_favorers: number;
  listing_active_count: number; review_count: number | null; review_average: number | null;
  created_timestamp: number; currency_code: string; url: string;
};

// Etsy sends some text HTML-escaped.
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'" };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|apos);/g, (_, e: string) => ENTITIES[e]!);

export function toListing(r: RawListing): Listing {
  return {
    id: r.listing_id,
    title: decode(r.title ?? ""),
    description: decode(r.description ?? ""),
    tags: (r.tags ?? []).map(decode),
    price: r.price?.divisor ? r.price.amount / r.price.divisor : null,
    currency: r.price?.currency_code ?? "USD",
    views: r.views ?? null,
    favorites: r.num_favorers ?? 0,
    createdAt: r.original_creation_timestamp,
    updatedAt: r.updated_timestamp,
    images: r.images ? r.images.length : null,
    hasVideo: r.images ? (r.videos?.length ?? 0) > 0 : null,
    url: r.url ?? null,
  };
}

const toShop = (r: RawShop): Shop => ({
  id: r.shop_id, name: r.shop_name, sold: r.transaction_sold_count ?? 0, favorites: r.num_favorers ?? 0,
  activeListings: r.listing_active_count ?? 0, reviewCount: r.review_count ?? 0, reviewAverage: r.review_average ?? null,
  createdAt: r.created_timestamp, currency: r.currency_code, url: r.url ?? null,
});

export class EtsySource implements MarketSource {
  readonly live = true;
  private next = 0;
  private key: string;
  private fetcher: typeof fetch;

  constructor(keystring: string, secret: string, fetcher: typeof fetch = fetch) {
    this.key = `${keystring}:${secret}`;
    this.fetcher = fetcher;
  }

  private async get<T>(path: string, params: Record<string, string | number> = {}, token?: string): Promise<T> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    for (let attempt = 0; ; attempt++) {
      const now = Date.now();
      const at = Math.max(now, this.next);
      this.next = at + GAP_MS;
      if (at > now) await new Promise((r) => setTimeout(r, at - now));

      let res: Response;
      try {
        res = await this.fetcher(url, { headers: { "x-api-key": this.key, ...(token && { authorization: `Bearer ${token}` }) }, signal: AbortSignal.timeout(15_000), cache: "no-store" });
      } catch (e) {
        console.error("Etsy request failed", path, e);
        throw new UserError("Could not reach Etsy. Try again in a minute.");
      }
      if (res.ok) return (await res.json()) as T;
      if (res.status === 429) {
        const wait = Number(res.headers.get("retry-after") ?? 1);
        // A long wait means the daily quota is gone, so waiting here would only hang the page.
        if (attempt < 2 && wait <= 5) { this.next = Date.now() + wait * 1000; continue; }
        throw new UserError("Etsy's request limit has been reached. Try again later.");
      }
      if (res.status === 404) throw new UserError("Etsy could not find that. Check the link or name.");
      if (res.status === 401 && token) throw new ReconnectError();
      console.error("Etsy error", res.status, path, (await res.text()).slice(0, 300));
      if (res.status === 401 || res.status === 403) throw new UserError("Etsy rejected this app's API key. Check the key and its approval status.");
      throw new UserError("Etsy returned an error. Try again in a minute.");
    }
  }

  // Search results do not include views, images or videos. The batch endpoint does.
  private async details(raw: RawListing[]): Promise<Listing[]> {
    if (!raw.length) return [];
    const full = await this.get<{ results: RawListing[] }>("/listings/batch", {
      listing_ids: raw.map((l) => l.listing_id).join(","), includes: "Images,Videos",
    });
    const byId = new Map(full.results.map((l) => [l.listing_id, l]));
    return raw.map((l) => toListing(byId.get(l.listing_id) ?? l));
  }

  async search(keyword: string): Promise<SearchResult> {
    const r = await this.get<{ count: number; results: RawListing[] }>("/listings/active", { keywords: keyword, limit: 100, sort_on: "score" });
    return { total: r.count, listings: await this.details(r.results) };
  }

  async listing(id: number) {
    return toListing(await this.get<RawListing>(`/listings/${id}`, { includes: "Images,Videos" }));
  }

  async shop(name: string) {
    const found = await this.get<{ results: RawShop[] }>("/shops", { shop_name: name, limit: 25 });
    const match = found.results.find((s) => s.shop_name.toLowerCase() === name.toLowerCase());
    if (!match) throw new UserError(`No Etsy shop is named "${name}". Enter the exact name from its Etsy link.`);
    const r = await this.get<{ results: RawListing[] }>(`/shops/${match.shop_id}/listings/active`, { limit: 100 });
    return { shop: toShop(match), listings: await this.details(r.results) };
  }

  // --- Calls made with a seller's own sign-in. Never put these results in the shared cache. ---

  async ownShop(token: string): Promise<Shop | null> {
    const me = await this.get<{ user_id: number; shop_id?: number | null }>("/users/me", {}, token);
    return me.shop_id ? toShop(await this.get<RawShop>(`/shops/${me.shop_id}`)) : null;
  }

  async ownListings(token: string, shopId: number, state: ListingState, max = 500) {
    const listings: Listing[] = [];
    let total = 0;
    while (listings.length < max) {
      const page = await this.get<{ count: number; results: RawListing[] }>(
        `/shops/${shopId}/listings`, { state, limit: 100, offset: listings.length, includes: "Images,Videos" }, token);
      total = page.count;
      listings.push(...page.results.map(toListing));
      if (page.results.length < 100) break;
    }
    return { total, listings };
  }
}
