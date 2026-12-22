import Link from "next/link";
import { APP_NAME } from "../../../lib/config.ts";
import { AuthForm } from "../form.tsx";

export const metadata = { title: "Log in" };
export default function Page() {
  return <main className="auth"><Link className="brand" href="/">{APP_NAME}</Link><h1>Log in</h1><AuthForm mode="login" /><p>New here? <Link href="/signup">Create an account</Link></p></main>;
}
