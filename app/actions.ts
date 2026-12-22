"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAiKind, type Block } from "../lib/ai-forms.ts";
import { readAiInput, runAi } from "../lib/ai-tools.ts";
import { acceptTerms, deleteAccount } from "../lib/accounts.ts";
import { currentUser, endSession, requireUser, signupAllowed, startSession } from "../lib/auth.ts";
import { aiReady } from "../lib/claude.ts";
import { cleanKeywords, SCORE_BATCH } from "../lib/bulk.ts";
import { PLANS } from "../lib/config.ts";
import { db } from "../lib/db.ts";
import { LISTING_STATES } from "../lib/etsy.ts";
import { gradeListing, type Grade } from "../lib/grade.ts";
import { removeResult, saveResult } from "../lib/history.ts";
import { cached, market } from "../lib/market.ts";
import { checkPassword, hashPassword } from "../lib/password.ts";
import { keywordReport, type KeywordReport } from "../lib/scoring.ts";
import { shopReport, type ShopReport } from "../lib/shop-report.ts";
import { beginConnection, connectionReady, ownShopListings, removeShop } from "../lib/shops.ts";
import { listingId, normaliseKeyword, shopName, splitTags } from "../lib/tags.ts";
import { UserError } from "../lib/types.ts";
import { metered } from "../lib/usage.ts";
import { writeListing, type Written } from "../lib/writer.ts";

export type State<T> = { data?: T; error?: string };

const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").slice(0, max);
const now = () => Math.floor(Date.now() / 1000);

async function run<T>(work: () => Promise<T>): Promise<State<T>> {
  try {
    const data = await work();
    revalidatePath("/app", "layout"); // refreshes the usage counts
    return { data };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error(e);
    return { error: "Something went wrong on our side. Try again." };
  }
}

// --- Accounts ---

export async function signup(_: State<null>, f: FormData): Promise<State<null>> {
  const email = text(f, "email").trim().toLowerCase();
  const password = text(f, "password", 500);
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  if (process.env.VERCEL && !process.env.SIGNUP_CODE) return { error: "Signup is closed until SIGNUP_CODE is set on the server." };
  if (!signupAllowed(text(f, "code").trim())) return { error: "That signup code is wrong." };
  if (f.get("agree") !== "on") return { error: "Tick the box to accept the terms and privacy policy." };
  const added = await db().get("insert into users (email, password, plan, created_at) values (?, ?, ?, ?) on conflict (email) do nothing returning id",
    email, await hashPassword(password), process.env.SIGNUP_CODE ? "pro" : "free", now()); // a private app has no one to upsell
  if (!added) return { error: "That email already has an account. Log in instead." };
  await acceptTerms(db(), added.id as number);
  await startSession(added.id as number);
  redirect("/app/keywords");
}

const DUMMY = hashPassword("no such user");

export async function login(_: State<null>, f: FormData): Promise<State<null>> {
  const email = text(f, "email").trim().toLowerCase();
  const since = now() - 900;
  await db().run("delete from login_failures where at < ?", since);
  const failures = (await db().get("select count(*) n from login_failures where email = ?", email))!.n as number;
  if (failures >= 10) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const user = await db().get("select id, password from users where email = ?", email);
  // Hash either way, so response time does not reveal which emails exist.
  const ok = await checkPassword(text(f, "password", 500), (user?.password as string | undefined) ?? (await DUMMY));
  if (!user || !ok) {
    await db().run("insert into login_failures values (?, ?)", email, now());
    return { error: "Email or password is wrong." };
  }
  await startSession(user.id as number);
  redirect("/app/keywords");
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function accept(f: FormData) {
  const user = (await currentUser()) ?? redirect("/login");
  if (f.get("agree") !== "on") redirect("/accept");
  await acceptTerms(db(), user.id);
  redirect("/app");
}

// Uses currentUser, so people who decline new terms can still delete their account.
export async function removeAccount(_: State<null>, f: FormData): Promise<State<null>> {
  const user = (await currentUser()) ?? redirect("/login");
  const row = (await db().get("select password from users where id = ?", user.id))!;
  if (!(await checkPassword(text(f, "password", 500), row.password as string))) return { error: "That password is wrong. Nothing was deleted." };
  await deleteAccount(db(), user.id);
  await endSession();
  redirect("/?deleted=1");
}

// --- Tools ---

const research = (keyword: string) => cached(`kw:${keyword}`, async () => keywordReport(keyword, await market().search(keyword)));

function readKeyword(f: FormData) {
  const k = normaliseKeyword(text(f, "keyword", 80));
  if (k.length < 2) throw new UserError("Enter a keyword to search.");
  return k;
}

export type KeywordResult = KeywordReport & { live: boolean; saved: boolean };

export async function searchKeyword(_: State<KeywordResult>, f: FormData): Promise<State<KeywordResult>> {
  const user = await requireUser();
  return run(async () => {
    const keyword = readKeyword(f);
    const report = await metered(db(), user, "keywords", () => research(keyword));
    const saved = Boolean(await db().get("select 1 from saved_keywords where user_id = ? and keyword = ?", user.id, keyword));
    return { ...report, live: market().live, saved };
  });
}

export async function saveKeyword(_: State<true>, f: FormData): Promise<State<true>> {
  const user = await requireUser();
  return run(async () => {
    const keyword = readKeyword(f);
    const count = (await db().get("select count(*) n from saved_keywords where user_id = ? and keyword <> ?", user.id, keyword))!.n as number;
    const max = PLANS[user.plan].saved;
    if (count >= max) throw new UserError(`Your plan holds ${max} saved keywords. Remove one first.`);
    // Scores come from the server, never from the form.
    const r = await research(keyword);
    await db().run("insert or replace into saved_keywords values (?, ?, ?, ?, ?, ?, ?, ?)",
      user.id, keyword, r.demand, r.difficulty, r.opportunity, r.total, market().live ? 1 : 0, now());
    return true as const;
  });
}

export type BulkScore = Pick<KeywordReport, "keyword" | "demand" | "difficulty" | "opportunity" | "total"> & { saved: boolean };
export type BulkScores = { scores: BulkScore[]; live: boolean; stopped?: string };

/** Scores up to SCORE_BATCH keywords. Keeps what it has if the allowance runs out or Etsy fails part way. */
export async function scoreKeywords(keywords: string[]): Promise<State<BulkScores>> {
  const user = await requireUser();
  return run(async () => {
    const list = cleanKeywords(Array.isArray(keywords) ? keywords.slice(0, SCORE_BATCH).join("\n").slice(0, 5000) : "").rows.slice(0, SCORE_BATCH);
    if (!list.length) throw new UserError("Add some keywords first.");
    const saved = new Set((await db().all("select keyword from saved_keywords where user_id = ?", user.id)).map((r) => r.keyword));
    const scores: BulkScore[] = [];
    let stopped: string | undefined;
    for (const { keyword } of list) {
      try {
        const { demand, difficulty, opportunity, total } = await metered(db(), user, "keywords", () => research(keyword));
        scores.push({ keyword, demand, difficulty, opportunity, total, saved: saved.has(keyword) });
      } catch (e) {
        if (!scores.length || !(e instanceof UserError)) throw e;
        stopped = `Scored ${scores.length} of ${list.length}. ${e.message}`;
        break;
      }
    }
    return { scores, live: market().live, stopped };
  });
}

export async function removeKeyword(f: FormData) {
  const user = await requireUser();
  await db().run("delete from saved_keywords where user_id = ? and keyword = ?", user.id, text(f, "keyword", 80));
  revalidatePath("/app/saved");
}

export type GradeResult = { title: string; grade: Grade; source: "draft" | "live" | "sample" };

export async function gradeDraft(_: State<GradeResult>, f: FormData): Promise<State<GradeResult>> {
  await requireUser();
  return run(async () => {
    const title = text(f, "title", 300).trim();
    if (!title) throw new UserError("Enter the listing title.");
    const grade = gradeListing({
      title, description: text(f, "description", 20_000), tags: splitTags(text(f, "tags", 2000)),
      images: Math.max(0, Math.min(20, Math.floor(Number(text(f, "images")) || 0))), hasVideo: f.get("video") === "on",
    });
    return { title, grade, source: "draft" as const };
  });
}

export async function gradeLink(_: State<GradeResult>, f: FormData): Promise<State<GradeResult>> {
  const user = await requireUser();
  return run(async () => {
    const id = listingId(text(f, "link", 500));
    if (!id) throw new UserError("Paste an Etsy listing link, or the number from it.");
    // Not cached: people regrade right after editing to see whether it helped.
    const l = await metered(db(), user, "listing", () => market().listing(id));
    return { title: l.title, grade: gradeListing(l), source: market().live ? ("live" as const) : ("sample" as const) };
  });
}

export async function lookupShop(_: State<ShopReport & { live: boolean }>, f: FormData): Promise<State<ShopReport & { live: boolean }>> {
  const user = await requireUser();
  return run(async () => {
    const name = shopName(text(f, "shop", 300));
    if (!name) throw new UserError("Enter a shop name or paste its Etsy link.");
    const report = await metered(db(), user, "shop", () =>
      cached(`shop:${name.toLowerCase()}`, async () => { const r = await market().shop(name); return shopReport(r.shop, r.listings); }));
    return { ...report, live: market().live };
  });
}

export async function connectShop() {
  const user = await requireUser();
  const url = connectionReady() ? await beginConnection(db(), user.id) : "/app/my-shops";
  redirect(url);
}

export async function disconnectShop(f: FormData) {
  const user = await requireUser();
  await removeShop(db(), user.id, Number(f.get("shop")));
  revalidatePath("/app/my-shops");
}

export async function gradeMyShop(_: State<ShopReport>, f: FormData): Promise<State<ShopReport>> {
  const user = await requireUser();
  return run(async () => {
    const state = LISTING_STATES.find((s) => s === f.get("state")) ?? "active";
    // Private listings, so this result is never cached.
    return metered(db(), user, "shop", async () => {
      const { shop, listings, total } = await ownShopListings(db(), user.id, Number(f.get("shop")), state);
      return shopReport(shop, listings, total);
    });
  });
}

export async function writeWithAi(_: State<Written & { grade: Grade }>, f: FormData): Promise<State<Written & { grade: Grade }>> {
  const user = await requireUser();
  return run(async () => {
    if (!aiReady()) throw new UserError("The AI writer needs a Claude API key. Add ANTHROPIC_API_KEY on the server.");
    const keyword = readKeyword(f);
    const product = text(f, "product", 6000).trim();
    if (product.length < 40) throw new UserError("Describe the item in a sentence or two: what it is, material, size, who it is for.");
    const written = await metered(db(), user, "optimize", async () => {
      // Sample tags are invented, so they never reach the writer.
      const related = market().live ? (await research(keyword)).related.map((t) => t.tag) : [];
      return writeListing({ product, keyword, related });
    });
    return { ...written, grade: gradeListing({ ...written, images: null, hasVideo: null }) };
  });
}

export type AiResult = { blocks: Block[]; saved: boolean };

export async function runAiTool(_: State<AiResult>, f: FormData): Promise<State<AiResult>> {
  const user = await requireUser();
  return run(async () => {
    const kind = text(f, "kind");
    if (!isAiKind(kind)) throw new UserError("That tool does not exist.");
    const input = readAiInput(kind, (name) => String(f.get(name) ?? ""));
    const blocks = await metered(db(), user, "ideas", () => runAi(kind, input));
    // The run is already paid for, so a failed save must not hide the result.
    const saved = await saveResult(db(), user.id, kind, input, blocks).then(() => true, (e) => { console.error(e); return false; });
    return { blocks, saved };
  });
}

export async function removeAiResult(f: FormData) {
  const user = await requireUser();
  await removeResult(db(), user.id, Number(text(f, "id")) || 0);
  revalidatePath("/app/history");
}
