import { median } from "./scoring.ts";

export type Gradable = {
  title: string;
  description: string;
  tags: string[];
  images: number | null;
  hasVideo: boolean | null;
  price?: number | null;
  updatedAt?: number | null; // epoch seconds
};

type Part = { name: string; weight: number; score: number; fixes: string[] };
export type Grade = {
  letter: "A" | "B" | "C" | "D" | "F";
  score: number;
  parts: Part[]; // worst first, by points lost
  skipped: string[];
};

export const MAX_TAGS = 13;
export const MAX_TAG_LENGTH = 20;

const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
const STOP = new Set(["the", "a", "an", "and", "or", "for", "of", "with", "in", "to", "on", "your"]);

function gradeTitle(title: string): Part {
  const w = words(title);
  const fixes: string[] = [];
  let score = 100;
  if (w.length < 4) { score -= 50; fixes.push("Say what the item is in the title: material, object and use."); }
  if (w.length > 15) { score -= 30; fixes.push(`Shorten the title to 15 words or fewer. It has ${w.length}.`); }
  const content = w.filter((x) => !STOP.has(x));
  const repeated = [...new Set(content.filter((x, i) => content.indexOf(x) !== i))];
  if (repeated.length) { score -= Math.min(30, repeated.length * 10); fixes.push(`Remove repeated words: ${repeated.slice(0, 4).join(", ")}.`); }
  const shouting = title.match(/\b\p{Lu}{4,}\b/gu) ?? [];
  if (shouting.length > 1) { score -= 15; fixes.push("Use normal capitalisation instead of all caps."); }
  return { name: "Title", weight: 20, score: Math.max(0, score), fixes };
}

function gradeTags(tags: string[]): Part {
  const clean = tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  const unique = [...new Set(clean)];
  const valid = unique.filter((t) => t.length <= MAX_TAG_LENGTH).slice(0, MAX_TAGS);
  const fixes: string[] = [];
  let score = (valid.length / MAX_TAGS) * 70;
  const phrases = valid.filter((t) => t.includes(" ")).length;
  score += valid.length ? (phrases / valid.length) * 30 : 0;
  if (valid.length < MAX_TAGS) fixes.push(`Use all ${MAX_TAGS} tags. ${valid.length} count right now.`);
  if (unique.length < clean.length) fixes.push("Replace duplicate tags with new phrases.");
  const long = unique.filter((t) => t.length > MAX_TAG_LENGTH);
  if (long.length) fixes.push(`Cut to ${MAX_TAG_LENGTH} characters: ${long.slice(0, 3).join(", ")}.`);
  if (phrases < valid.length) fixes.push(`Turn ${valid.length - phrases} single-word tag${valid.length - phrases > 1 ? "s" : ""} into phrases buyers type.`);
  return { name: "Tags", weight: 25, score, fixes };
}

function gradeMedia(images: number, hasVideo: boolean | null): Part {
  const fixes: string[] = [];
  const photo = Math.min(1, images / 8);
  if (images < 8) fixes.push(`Add ${8 - images} more photo${images === 7 ? "" : "s"}: scale, detail, in use, packaging.`);
  if (hasVideo === false) fixes.push("Add a short video.");
  return { name: "Photos and video", weight: 20, score: hasVideo === null ? photo * 100 : photo * 80 + (hasVideo ? 20 : 0), fixes };
}

function gradeDescription(description: string, title: string): Part {
  const n = words(description).length;
  const fixes: string[] = [];
  let score = Math.min(1, n / 150) * 60;
  if (n < 150) fixes.push(`Write at least 150 words covering size, material, care and delivery. It has ${n}.`);
  const opening = new Set(words(description.slice(0, 200)));
  const key = words(title).filter((w) => !STOP.has(w)).slice(0, 6);
  const hits = key.filter((w) => opening.has(w)).length;
  if (key.length && hits / key.length >= 0.4) score += 25;
  else fixes.push("Name the item in the first sentence, using the main words from the title.");
  if (/\n\s*\n|\n\s*[-•*]/.test(description)) score += 15;
  else fixes.push("Break the description into short paragraphs or a list.");
  return { name: "Description", weight: 15, score, fixes };
}

function gradePrice(price: number, comparable: number[]): Part {
  const ratio = price / median(comparable)!;
  const fixes: string[] = [];
  let score = 100;
  if (ratio > 2) { score = 50; fixes.push("Priced at more than twice the median for similar listings. Make the reason clear in the photos and description."); }
  else if (ratio < 0.5) { score = 50; fixes.push("Priced at less than half the median for similar listings. Check your margin."); }
  return { name: "Price", weight: 10, score, fixes };
}

function gradeFreshness(updatedAt: number, now: number): Part {
  const days = (now - updatedAt) / 86_400;
  const score = days <= 120 ? 100 : days <= 365 ? 60 : 20;
  return { name: "Freshness", weight: 10, score, fixes: score < 100 ? [`Review this listing. It was last updated ${Math.round(days)} days ago.`] : [] };
}

export const letterFor = (score: number): Grade["letter"] =>
  score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";

/** Rule-based, no AI. Parts without enough data are left out and the rest reweighted. */
export function gradeListing(l: Gradable, comparablePrices: number[] = [], now = Date.now() / 1000): Grade {
  const parts = [gradeTitle(l.title), gradeTags(l.tags), gradeDescription(l.description, l.title)];
  const skipped: string[] = [];
  if (l.images !== null) parts.push(gradeMedia(l.images, l.hasVideo)); else skipped.push("Photos and video");
  if (l.price != null && comparablePrices.length >= 10) parts.push(gradePrice(l.price, comparablePrices)); else skipped.push("Price");
  if (l.updatedAt != null) parts.push(gradeFreshness(l.updatedAt, now)); else skipped.push("Freshness");
  const weight = parts.reduce((a, p) => a + p.weight, 0);
  const score = Math.round(parts.reduce((a, p) => a + p.score * p.weight, 0) / weight);
  const lost = (p: Part) => (100 - p.score) * p.weight;
  return {
    letter: letterFor(score),
    score,
    parts: parts.map((p) => ({ ...p, score: Math.round(p.score) })).sort((a, b) => lost(b) - lost(a)),
    skipped,
  };
}
