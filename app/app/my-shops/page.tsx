import { PLANS } from "../../../lib/config.ts";
import { requireUser } from "../../../lib/auth.ts";
import { db } from "../../../lib/db.ts";
import { connectionReady, listShops } from "../../../lib/shops.ts";
import { connectShop, disconnectShop } from "../../actions.ts";
import { MyShopTool } from "./tool.tsx";

export const metadata = { title: "My shops" };

const RESULT: Record<string, { ok?: boolean; text: string }> = {
  connected: { ok: true, text: "Shop connected. Grade its listings below." },
  cancelled: { text: "The shop was not connected, because Etsy did not get your approval." },
  expired: { text: "That connection link has expired. Connect the shop again." },
  "no-shop": { text: "That Etsy account has no shop. Sign in to Etsy with the account that owns the shop." },
  limit: { text: "Your plan has no room for another shop. Disconnect one first." },
  failed: { text: "Etsy did not finish the connection. Try again in a minute." },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await requireUser();
  const { result = "" } = await searchParams;
  const shops = await listShops(db(), user.id);
  const notice = Object.hasOwn(RESULT, result) ? RESULT[result] : undefined;
  const ready = connectionReady();
  return (
    <>
      <header><h1>My shops</h1><p className="lede">Connect your Etsy shop to grade its listings, including drafts and expired ones. Each run covers up to 500.</p></header>
      {notice && <p className={notice.ok ? "banner" : "error"} role="status">{notice.text}</p>}
      {!ready && <p className="banner">Shop connection is not set up on this server yet. It needs an approved Etsy API key and a public web address.</p>}
      {shops.map((s) => (
        <section className="card stack" key={s.id}>
          <div className="head">
            <div><h2>{s.name}</h2><p className="hint">Connected {new Date(s.connectedAt * 1000).toISOString().slice(0, 10)}</p></div>
            <form action={disconnectShop}><input type="hidden" name="shop" value={s.id} /><button className="btn quiet small" aria-label={`Disconnect ${s.name}`}>Disconnect</button></form>
          </div>
          {s.needsReconnect ? <p className="error">Etsy ended this connection. Connect the shop again to keep using it.</p> : ready && <MyShopTool shop={s.id} />}
        </section>
      ))}
      {ready && (
        <section className="stack">
          <form action={connectShop}><button className={shops.length ? "btn quiet" : "btn"}>{shops.length ? "Connect a shop" : "Connect your Etsy shop"}</button></form>
          <p className="hint">You approve this on Etsy’s own site. We can read your shop and listings, and cannot change them or see your orders. Disconnecting deletes our access. Your plan connects up to {PLANS[user.plan].shops} shops.</p>
        </section>
      )}
    </>
  );
}
