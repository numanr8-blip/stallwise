import Link from "next/link";
import type { ReactNode } from "react";
import { Nav } from "../../components/nav.tsx";
import { requireUser } from "../../lib/auth.ts";
import { APP_NAME, ETSY_NOTICE, PLANS, TOOL_LABEL, type Tool } from "../../lib/config.ts";
import { db } from "../../lib/db.ts";
import { isLive } from "../../lib/market.ts";
import { usedToday } from "../../lib/usage.ts";
import { logout } from "../actions.ts";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { limits, name } = PLANS[user.plan];
  return (
    <div className="shell">
      <aside className="side">
        <Link className="brand" href="/">{APP_NAME}</Link>
        <Nav />
        <section className="allow" aria-label="Used today">
          <strong>Used today, {name} plan</strong>
          {(Object.keys(limits) as Tool[]).map((t) => <div key={t}><span>{TOOL_LABEL[t]}</span><span>{usedToday(db(), user.id, t)} of {limits[t]}</span></div>)}
        </section>
        <div className="account"><span>{user.email}</span><form action={logout}><button className="btn quiet small">Log out</button></form></div>
      </aside>
      <main className="main">
        {!isLive() && <p className="banner"><strong>Sample data.</strong> Keyword, listing link and shop results are invented until an Etsy API key is added. Draft grading and the profit calculator are real.</p>}
        {children}
        <footer>{ETSY_NOTICE}</footer>
      </main>
    </div>
  );
}
