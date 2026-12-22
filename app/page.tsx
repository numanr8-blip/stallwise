import Link from "next/link";
import { Footer } from "../components/footer.tsx";
import { SampleTag, Scores } from "../components/ui.tsx";
import { currentUser } from "../lib/auth.ts";
import { APP_NAME } from "../lib/config.ts";
import { SampleSource } from "../lib/sample.ts";
import { keywordReport } from "../lib/scoring.ts";

const FEATURES = [
  ["Keyword finder", "See how much attention a phrase gets, how crowded it is, and which tags the ranking listings share."],
  ["Listing grader", "Get an A to F grade from fixed rules, with the fixes that gain the most points first. Works on drafts too."],
  ["Shop analyser", "Look up a shop’s sales count, price range and tags, and grade its listings."],
  ["Listing writer", "Turn your notes into a title, 13 tags and a description. It flags missing facts instead of making them up."],
  ["Profit calculator", "Enter your costs and see what you keep after fees, and the lowest price that breaks even."],
  ["Bulk keywords", "Paste a long list to remove repeats, spot phrases too long for a tag, and score the rest."],
  ["Shop name ideas", "Get names in the format Etsy accepts, built from what you sell and a style you choose."],
  ["Shop privacy policy", "Answer a few questions and get a draft policy for your own shop."],
  ["Niche and product ideas", "Describe your skills and get narrow niches or specific products, each with risks to check."],
  ["AI listing audit", "See your listing as a buyer would, with the unclear parts pointed out and rewritten."],
  ["Review insights", "Paste reviews to see what buyers praise, what bothers them and what to change."],
  ["Brand builder", "Get a tagline, colours, shop story and writing style that belong together."],
  ["Saved keywords", "Keep a shortlist with its scores while you decide what to make."],
] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const user = await currentUser();
  const keyword = "walnut watch stand";
  const example = keywordReport(keyword, await new SampleSource().search(keyword));
  return (
    <>
      <div className="wrap">
        <header className="top">
          <Link className="brand" href="/">{APP_NAME}</Link>
          {user ? <Link className="btn small" href="/app/keywords">Open the app</Link>
            : <><Link className="btn small quiet" href="/login">Log in</Link><Link className="btn small" href="/signup">Create account</Link></>}
        </header>
        {deleted && <p className="banner" role="status">Your account and its data have been deleted.</p>}
        <main className="hero">
          <div>
            <h1>Know what to list before you make it</h1>
            <p>{APP_NAME} helps Etsy sellers pick keywords they can rank for, fix weak listings, and price with the fees counted.</p>
            <Link className="btn" href={user ? "/app/keywords" : "/signup"}>{user ? "Open the app" : "Create a free account"}</Link>
          </div>
          <section className="card" aria-label="Example keyword report">
            <div className="head"><h2>{keyword}</h2><SampleTag /></div>
            <Scores r={example} />
            <ul className="chips">{example.related.slice(0, 6).map((t) => <li key={t.tag}>{t.tag}</li>)}</ul>
          </section>
        </main>
      </div>
      <section className="features"><div className="wrap">
        <h2>Tools for the decisions you make each week</h2>
        <dl>{FEATURES.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
      </div></section>
      <div className="wrap">
        <section className="honest">
          <h2>What the scores can and cannot tell you</h2>
          <p>Etsy does not publish search volume. Demand here is an estimate, based on the views and favourites that ranking listings collect each day.</p>
          <p>Every report shows how many listings it sampled, so you can judge how far to trust it.</p>
        </section>
        <Footer />
      </div>
    </>
  );
}
