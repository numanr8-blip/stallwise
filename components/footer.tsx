import Link from "next/link";
import { ETSY_NOTICE } from "../lib/config.ts";

export const Footer = () => (
  <footer>{ETSY_NOTICE}<nav aria-label="Legal"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav></footer>
);
