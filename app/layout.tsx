import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/instrument-sans/index.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { APP_NAME } from "../lib/config.ts";

export const metadata: Metadata = {
  title: { default: `${APP_NAME}: keyword research and listing grades for Etsy sellers`, template: `%s · ${APP_NAME}` },
  description: "Score keywords, grade listings, study shops and work out profit.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><div className="awning" aria-hidden />{children}</body></html>;
}
