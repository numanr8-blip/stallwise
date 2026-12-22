import type { Listing, MarketSource } from "./types.ts";

// Invented data, so the app can be used before Etsy approves an API key.
// The same input always gives the same output. The UI labels all of it as sample data.

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEADS = ["personalized", "handmade", "custom", "minimalist", "vintage", "rustic", "modern", "engraved", "boho", "small"];
const TAILS = ["gift", "for her", "for him", "decor", "set", "birthday gift", "wedding gift", "housewarming"];
const SHOP_ITEMS = ["ceramic mug", "linen apron", "oak shelf", "wool scarf", "silver ring", "soy candle", "leather wallet", "botanical print"];
const PROSE = "Made to order in a small workshop and checked by hand before it ships. Each piece varies slightly in grain and colour. Wipe clean with a dry cloth and keep out of direct sun. Orders leave the workshop within five working days with tracking.";

function makeListing(topic: string, r: () => number, now: number): Listing {
  const pick = (a: string[]) => a[Math.floor(r() * a.length)]!;
  const age = 10 + Math.pow(r(), 1.5) * 1400;
  const pull = Math.pow(r(), 2) * 25;
  const core = topic.split(" ").slice(-2).join(" ");
  const pool = [topic, ...LEADS.map((l) => `${l} ${core}`), ...TAILS.map((t) => `${core} ${t}`), core.split(" ").at(-1)!];
  const tags = pool.filter((t) => t.length <= 20).sort(() => r() - 0.5).slice(0, 5 + Math.floor(r() * 9));
  const title = `${pick(LEADS)} ${topic}, ${pick(TAILS)}`;
  return {
    id: 100_000_000 + Math.floor(r() * 900_000_000),
    title: title[0]!.toUpperCase() + title.slice(1),
    description: `This ${topic} is ${pick(LEADS)}.\n\n${Array(1 + Math.floor(r() * 4)).fill(PROSE).join("\n\n")}`,
    tags,
    price: Math.round(800 + r() * 5200) / 100,
    currency: "USD",
    views: Math.round(pull * age),
    favorites: Math.round(pull * age * (0.02 + r() * 0.05)),
    createdAt: Math.floor(now - age * 86_400),
    updatedAt: Math.floor(now - r() * Math.min(age, 500) * 86_400),
    images: 2 + Math.floor(r() * 9),
    hasVideo: r() > 0.6,
    url: null,
  };
}

export class SampleSource implements MarketSource {
  readonly live = false;
  private now = () => Math.floor(Date.now() / 1000);

  async search(keyword: string) {
    const r = rng(keyword);
    // Longer phrases get fewer competitors, as on a real marketplace.
    const total = Math.round(Math.pow(10, 5.8 - keyword.split(" ").length * 0.6 + r() * 0.8));
    return { total, listings: Array.from({ length: Math.min(100, total) }, () => makeListing(keyword, r, this.now())) };
  }

  async listing(id: number) {
    const r = rng(String(id));
    return { ...makeListing(SHOP_ITEMS[Math.floor(r() * SHOP_ITEMS.length)]!, r, this.now()), id };
  }

  async shop(name: string) {
    const r = rng(name.toLowerCase());
    const count = 12 + Math.floor(r() * 30);
    const listings = Array.from({ length: count }, () => makeListing(SHOP_ITEMS[Math.floor(r() * SHOP_ITEMS.length)]!, r, this.now()));
    const sold = Math.floor(200 + r() * 9000);
    return {
      shop: {
        id: Math.floor(r() * 1e8), name, sold, favorites: Math.floor(sold * 0.4), activeListings: count,
        reviewCount: Math.floor(sold * 0.2), reviewAverage: 4.5 + Math.round(r() * 50) / 100,
        createdAt: this.now() - Math.floor((300 + r() * 2000) * 86_400), currency: "USD", url: null,
      },
      listings,
    };
  }
}
