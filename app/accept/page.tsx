import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteAccount } from "../../components/delete-account.tsx";
import { hasAccepted } from "../../lib/accounts.ts";
import { currentUser } from "../../lib/auth.ts";
import { APP_NAME } from "../../lib/config.ts";
import { db } from "../../lib/db.ts";
import { accept, logout } from "../actions.ts";

export const metadata = { title: "Updated terms" };
export default async function Page() {
  const user = (await currentUser()) ?? redirect("/login");
  if (await hasAccepted(db(), user.id)) redirect("/app");
  return (
    <main className="auth">
      <span className="brand">{APP_NAME}</span>
      <h1>Our terms have changed</h1>
      <p>Read the <Link href="/terms" target="_blank">terms</Link> and <Link href="/privacy" target="_blank">privacy policy</Link>, then accept them to carry on.</p>
      <form action={accept} className="form">
        <label className="check"><input type="checkbox" name="agree" required /><span>I am 18 or older and accept both.</span></label>
        <div><button className="btn">Accept and continue</button></div>
      </form>
      <form action={logout}><button className="btn quiet small">Log out instead</button></form>
      <details><summary>Delete my account instead</summary><div style={{ marginTop: 16 }}><DeleteAccount /></div></details>
    </main>
  );
}
