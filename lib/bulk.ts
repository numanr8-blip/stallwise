import { MAX_TAG_LENGTH } from "./grade.ts";

export const MAX_BULK = 500; // keywords cleaned at once
export const SCORE_BATCH = 20; // keywords scored per click

export type BulkRow = { keyword: string; length: number; words: number; fits: boolean; similarTo: string | null };
export type BulkResult = { rows: BulkRow[]; duplicates: number; cut: number };

// "mugs" and "mug", or "gift mom" and "mom gift", reach the same buyers.
const stem = (w: string) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const signature = (k: string) => k.split(" ").map(stem).sort().join(" ");

/** Turns a pasted list into tidy unique keywords, in the order they were pasted. */
export function cleanKeywords(text: string): BulkResult {
  const seen = new Set<string>();
  const first = new Map<string, string>();
  const rows: BulkRow[] = [];
  let duplicates = 0;
  let cut = 0;
  for (const part of text.split(/[,;\t\r\n]+/)) {
    const keyword = part.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{M}\p{N}\s'\-]/gu, " ")
      .replace(/\s+/g, " ").replace(/^[\s'\-]+|[\s'\-]+$/g, "");
    if (keyword.length < 2 || keyword.length > 80) continue;
    if (seen.has(keyword)) { duplicates++; continue; }
    if (rows.length >= MAX_BULK) { cut++; continue; }
    seen.add(keyword);
    const sig = signature(keyword);
    const similarTo = first.get(sig) ?? null;
    if (!similarTo) first.set(sig, keyword);
    rows.push({ keyword, length: keyword.length, words: keyword.split(" ").length, fits: keyword.length <= MAX_TAG_LENGTH, similarTo });
  }
  return { rows, duplicates, cut };
}

type Score = { opportunity: number | null; demand: number | null; difficulty: number; total: number };

/** `sample` puts a warning column in the file, so invented scores stay labelled outside the app. */
export function toCsv(rows: BulkRow[], scores: Record<string, Score>, sample: boolean): string {
  const scored = rows.some((r) => scores[r.keyword]);
  const head = ["Keyword", "Characters", "Fits a tag", "Similar to", ...(scored ? ["Opportunity", "Demand", "Difficulty", "Listings", ...(sample ? ["Note"] : [])] : [])];
  // Keywords hold only letters, digits, spaces, apostrophes and inner hyphens, so no quoting is needed.
  return [head, ...rows.map((r) => {
    const s = scores[r.keyword];
    return [r.keyword, r.length, r.fits ? "yes" : "no", r.similarTo ?? "",
      ...(scored ? [s?.opportunity ?? "", s?.demand ?? "", s?.difficulty ?? "", s?.total ?? "", ...(sample ? [s ? "Sample data" : ""] : [])] : [])];
  })].map((r) => r.join(",")).join("\r\n");
}
