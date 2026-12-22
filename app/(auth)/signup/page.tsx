import Link from "next/link";
import { APP_NAME } from "../../../lib/config.ts";
import { AuthForm } from "../form.tsx";

export const metadata = { title: "Create your account" };
export default function Page() {
  return <main className="auth"><Link className="brand" href="/">{APP_NAME}</Link><h1>Create your account</h1><AuthForm mode="signup" /><p>Have an account? <Link href="/login">Log in</Link></p></main>;
}
