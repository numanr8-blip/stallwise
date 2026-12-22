// Etsy shop names are 4 to 20 letters or numbers with no spaces.
export const MIN_NAME = 4;
export const MAX_NAME = 20;

export const STYLES = {
  warm: { name: "Warm and homely", before: ["Cosy", "Hearth", "Honey", "Gentle", "Sunday", "Little", "Kind", "Amber"], after: ["Nook", "Hearth", "House", "Corner", "Kitchen", "Nest", "Porch", "Table"] },
  modern: { name: "Clean and modern", before: ["Form", "North", "Plain", "Studio", "Line", "Mono", "True", "Bright"], after: ["Studio", "Works", "Supply", "Lab", "Form", "Edit", "Goods", "Dept"] },
  nature: { name: "Nature", before: ["Willow", "Fern", "Moss", "River", "Wild", "Juniper", "Meadow", "Cedar"], after: ["Grove", "Field", "Fern", "Creek", "Hollow", "Bloom", "Meadow", "Branch"] },
  vintage: { name: "Vintage", before: ["Old", "Velvet", "Brass", "Attic", "Penny", "Heirloom", "Faded", "Market"], after: ["Attic", "Trunk", "Parlour", "Emporium", "Relics", "Market", "Cabinet", "Mercantile"] },
  playful: { name: "Playful", before: ["Happy", "Jolly", "Pocket", "Bubble", "Merry", "Wonky", "Lucky", "Pepper"], after: ["Pop", "Parade", "Party", "Pocket", "Patch", "Club", "Factory", "Jar"] },
  elegant: { name: "Elegant", before: ["Pearl", "Silk", "Ivory", "Belle", "Luna", "Grace", "Maison", "Opal"], after: ["Atelier", "Maison", "Rose", "Pearl", "Salon", "Collective", "House", "Lane"] },
} as const;
export type Style = keyof typeof STYLES;

const SKIP = new Set(["a", "an", "and", "the", "for", "of", "with", "in", "to", "my", "etsy", "shop", "handmade"]);
const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1).toLowerCase();
const parts = (s: string) => (s.normalize("NFD").replace(/\p{M}/gu, "").replace(/['’]/g, "").match(/[A-Za-z0-9]+/g) ?? [])
  .filter((w) => !SKIP.has(w.toLowerCase())).slice(0, 6).map(cap);
const single = (w: string) => (w.length > 3 && /[^s]s$/i.test(w) ? w.slice(0, -1) : w);

/** Every name that fits Etsy's rules, in a mixed order that alternates between patterns. */
export function shopNames(sells: string, own: string, style: Style): string[] {
  const items = [...new Set(parts(sells).map(single))];
  const mine = parts(own).slice(0, 2);
  const { before, after } = STYLES[style];
  const groups = [
    mine.flatMap((m) => items.map((i) => m + i)),
    before.flatMap((b, n) => (items.length ? [b + items[n % items.length]!] : [])),
    mine.flatMap((m) => after.map((a) => m + a)),
    after.flatMap((a, n) => (items.length ? [items[n % items.length]! + a] : [])),
    before.flatMap((b, n) => (items.length ? [`${b}And${items[(n + 1) % items.length]!}`] : [])),
    mine.flatMap((m) => items.map((i) => `${i}By${m}`)),
    before.flatMap((b) => items.map((i) => b + i)),
    after.flatMap((a) => items.map((i) => i + a)),
  ];
  const out = new Map<string, string>();
  for (let i = 0; groups.some((g) => i < g.length); i++)
    for (const g of groups) {
      const n = g[i];
      if (!n || n.length < MIN_NAME || n.length > MAX_NAME || /etsy/i.test(n)) continue;
      // "FernFern" and "HouseHouse" read as mistakes.
      if (/^(.+)(?:And)?\1$/i.test(n)) continue;
      if (!out.has(n.toLowerCase())) out.set(n.toLowerCase(), n);
    }
  return [...out.values()];
}
