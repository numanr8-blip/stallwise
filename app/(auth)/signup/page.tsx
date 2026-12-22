import Link from "next/link";
import { APP_NAME } from "../../../lib/config.ts";
import { AuthForm } from "../form.tsx";

export const metadata = { title: "Create your account" };
export const dynamic = "force-dynamic"; // reads SIGNUP_CODE when requested, not at build time
export default function Page() {
  return <main className="auth"><Link className="brand" href="/">{APP_NAME}</Link><h1>Create your account</h1><AuthForm mode="signup" needsCode={Boolean(process.env.SIGNUP_CODE)} /><p>Have an account? <Link href="/login">Log in</Link></p></main>;
}
