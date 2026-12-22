import { MAX_TAG_LENGTH, MAX_TAGS } from "./grade.ts";

/** Keeps only tags Etsy will accept: unique, 20 characters or fewer, at most 13. */
export function cleanTags(tags: string[]): string[] {
  const out = new Set<string>();
  for (const t of tags) {
    const v = t.trim().toLowerCase().replace(/[^\p{L}\p{N}\s'\-]/gu, "").replace(/\s+/g, " ").trim();
    if (v && v.length <= MAX_TAG_LENGTH) out.add(v);
  }
  return [...out].slice(0, MAX_TAGS);
}

export const splitTags = (s: string) => s.split(/[,\n]/).map((t) => t.trim()).filter(Boolean);

export function listingId(input: string): number | null {
  const m = input.trim().match(/^(\d{5,15})$/) ?? input.match(/\/listing\/(\d{5,15})/);
  return m ? Number(m[1]) : null;
}

export function shopName(input: string): string | null {
  const m = input.match(/\/shop\/([A-Za-z0-9]+)/) ?? input.match(/^(?:https?:\/\/)?([A-Za-z0-9]+)\.etsy\.com/) ?? input.trim().match(/^([A-Za-z0-9]{2,30})$/);
  return m && m[1]!.toLowerCase() !== "www" ? m[1]! : null;
}

export const normaliseKeyword = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
