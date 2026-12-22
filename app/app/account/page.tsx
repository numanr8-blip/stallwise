import { DeleteAccount } from "../../../components/delete-account.tsx";
import { requireUser } from "../../../lib/auth.ts";
import { PLANS } from "../../../lib/config.ts";

export const metadata = { title: "Account" };
export default async function Page() {
  const user = await requireUser();
  return (
    <>
      <header><h1>Account</h1><p className="lede">{user.email}, {PLANS[user.plan].name} plan</p></header>
      <section className="card stack"><h2>Delete account</h2><DeleteAccount /></section>
    </>
  );
}
