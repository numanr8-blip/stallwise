import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "../../components/footer.tsx";
import { Nav } from "../../components/nav.tsx";
import { requireUser } from "../../lib/auth.ts";
import { APP_NAME, PLANS, TOOL_LABEL, type Tool } from "../../lib/config.ts";
import { db } from "../../lib/db.ts";
import { isLive } from "../../lib/market.ts";
import { usedToday } from "../../lib/usage.ts";
import { logout } from "../actions.ts";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { limits, name } = PLANS[user.plan];
  const tools = Object.keys(limits) as Tool[];
  const used = await Promise.all(tools.map((t) => usedToday(db(), user.id, t)));
  return (
    <div className="shell">
      <aside className="side">
        <Link className="brand" href="/">{APP_NAME}</Link>
        <Nav />
        <section className="allow" aria-label="Used today">
          <strong>Used today, {name} plan</strong>
          {tools.map((t, i) => <div key={t}><span>{TOOL_LABEL[t]}</span><span>{used[i]} of {limits[t]}</span></div>)}
        </section>
        <div className="account"><Link href="/app/account">{user.email}</Link><form action={logout}><button className="btn quiet small">Log out</button></form></div>
      </aside>
      <main className="main">
        {!isLive() && <p className="banner"><strong>Sample data.</strong> Keyword, listing link and shop results are invented until an Etsy API key is added. Draft grading and the profit calculator are real.</p>}
        {children}
        <Footer />
      </main>
    </div>
  );
}
