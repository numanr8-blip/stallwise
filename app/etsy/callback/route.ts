import type { NextRequest } from "next/server";
import { currentUser } from "../../../lib/auth.ts";
import { db } from "../../../lib/db.ts";
import { ConnectError, connectionReady, finishConnection } from "../../../lib/shops.ts";
import { UserError } from "../../../lib/types.ts";

// Built from APP_URL, since the request's own host can be an internal one behind a proxy.
const go = (path: string) => new Response(null, { status: 303, headers: { location: `${process.env.APP_URL ?? ""}${path}`, "cache-control": "no-store" } });

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) return go("/login");
  const q = req.nextUrl.searchParams;
  const state = q.get("state"), code = q.get("code");
  if (!connectionReady() || q.get("error") || !state || !code) return go("/app/my-shops?result=cancelled");
  try {
    await finishConnection(db(), user, state, code);
    return go("/app/my-shops?result=connected");
  } catch (e) {
    if (e instanceof ConnectError) return go(`/app/my-shops?result=${e.reason}`);
    if (!(e instanceof UserError)) console.error(e);
    return go("/app/my-shops?result=failed");
  }
}
