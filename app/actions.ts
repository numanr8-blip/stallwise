"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { acceptTerms, deleteAccount } from "../lib/accounts.ts";
import { currentUser, endSession, requireUser, signupAllowed, startSession } from "../lib/auth.ts";
import { PLANS } from "../lib/config.ts";
import { db } from "../lib/db.ts";
import { LISTING_STATES } from "../lib/etsy.ts";
import { gradeListing, type Grade } from "../lib/grade.ts";
import { cached, market } from "../lib/market.ts";
import { checkPassword, hashPassword } from "../lib/password.ts";
import { keywordReport, type KeywordReport } from "../lib/scoring.ts";
import { shopReport, type ShopReport } from "../lib/shop-report.ts";
import { beginConnection, connectionReady, ownShopListings, removeShop } from "../lib/shops.ts";
import { listingId, normaliseKeyword, shopName, splitTags } from "../lib/tags.ts";
import { UserError } from "../lib/types.ts";
import { metered } from "../lib/usage.ts";
import { writeListing, writerReady, type Written } from "../lib/writer.ts";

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
  if (!signupAllowed(text(f, "code").trim())) return { error: "That signup code is wrong." };
  if (f.get("agree") !== "on") return { error: "Tick the box to accept the terms and privacy policy." };
  const added = db().prepare("insert into users (email, password, created_at) values (?, ?, ?) on conflict (email) do nothing")
    .run(email, await hashPassword(password), now());
  if (!added.changes) return { error: "That email already has an account. Log in instead." };
  acceptTerms(db(), Number(added.lastInsertRowid));
  await startSession(Number(added.lastInsertRowid));
  redirect("/app/keywords");
}

const DUMMY = hashPassword("no such user");

export async function login(_: State<null>, f: FormData): Promise<State<null>> {
  const email = text(f, "email").trim().toLowerCase();
  const since = now() - 900;
  db().prepare("delete from login_failures where at < ?").run(since);
  const failures = db().prepare("select count(*) n from login_failures where email = ?").get(email)!.n as number;
  if (failures >= 10) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const user = db().prepare("select id, password from users where email = ?").get(email);
  // Hash either way, so response time does not reveal which emails exist.
  const ok = await checkPassword(text(f, "password", 500), (user?.password as string | undefined) ?? (await DUMMY));
  if (!user || !ok) {
    db().prepare("insert into login_failures values (?, ?)").run(email, now());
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
  acceptTerms(db(), user.id);
  redirect("/app");
}

// Uses currentUser, so people who decline new terms can still delete their account.
export async function removeAccount(_: State<null>, f: FormData): Promise<State<null>> {
  const user = (await currentUser()) ?? redirect("/login");
  const row = db().prepare("select password from users where id = ?").get(user.id)!;
  if (!(await checkPassword(text(f, "password", 500), row.password as string))) return { error: "That password is wrong. Nothing was deleted." };
  deleteAccount(db(), user.id);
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
    const saved = Boolean(db().prepare("select 1 from saved_keywords where user_id = ? and keyword = ?").get(user.id, keyword));
    return { ...report, live: market().live, saved };
  });
}

export async function saveKeyword(_: State<true>, f: FormData): Promise<State<true>> {
  const user = await requireUser();
  return run(async () => {
    const keyword = readKeyword(f);
    const count = db().prepare("select count(*) n from saved_keywords where user_id = ? and keyword <> ?").get(user.id, keyword)!.n as number;
    const max = PLANS[user.plan].saved;
    if (count >= max) throw new UserError(`Your plan holds ${max} saved keywords. Remove one first.`);
    // Scores come from the server, never from the form.
    const r = await research(keyword);
    db().prepare("insert or replace into saved_keywords values (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(user.id, keyword, r.demand, r.difficulty, r.opportunity, r.total, market().live ? 1 : 0, now());
    return true as const;
  });
}

export async function removeKeyword(f: FormData) {
  const user = await requireUser();
  db().prepare("delete from saved_keywords where user_id = ? and keyword = ?").run(user.id, text(f, "keyword", 80));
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
  const url = connectionReady() ? beginConnection(db(), user.id) : "/app/my-shops";
  redirect(url);
}

export async function disconnectShop(f: FormData) {
  const user = await requireUser();
  removeShop(db(), user.id, Number(f.get("shop")));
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
    if (!writerReady()) throw new UserError("The AI writer needs a Claude API key. Add ANTHROPIC_API_KEY on the server.");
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
