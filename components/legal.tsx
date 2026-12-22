import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME, TERMS_VERSION } from "../lib/config.ts";
import { Footer } from "./footer.tsx";

const { OPERATOR_NAME, SUPPORT_EMAIL, GOVERNING_LAW } = process.env;

export const Operator = () => OPERATOR_NAME ? <>{OPERATOR_NAME}</> : <mark>[operator name]</mark>;
export const Support = () => SUPPORT_EMAIL ? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : <mark>[support email]</mark>;
export const Law = () => GOVERNING_LAW ? <>{GOVERNING_LAW}</> : <mark>[country or state]</mark>;

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="legal">
      <Link className="brand" href="/">{APP_NAME}</Link>
      <main>
        <h1 style={{ marginTop: 28 }}>{title}</h1>
        <p className="hint">Version of {TERMS_VERSION}</p>
        {!(OPERATOR_NAME && SUPPORT_EMAIL && GOVERNING_LAW) && <p className="banner"><strong>Draft, not in force.</strong> The highlighted details are still missing.</p>}
        {children}
      </main>
      <Footer />
    </div>
  );
}
