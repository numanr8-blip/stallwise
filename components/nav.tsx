"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AI_FORMS, type AiKind } from "../lib/ai-forms.ts";

const ai = (k: AiKind) => [`/app/ai/${k}`, AI_FORMS[k].name] as const;
const GROUPS: [string, (readonly [string, string])[]][] = [
  ["Research", [["/app/keywords", "Keyword finder"], ["/app/bulk", "Bulk keywords"], ["/app/saved", "Saved keywords"], ["/app/shop", "Shop analyser"], ai("reviews")]],
  ["Ideas", [ai("niches"), ai("products")]],
  ["Listings", [["/app/listing", "Listing grader"], ai("audit"), ["/app/write", "Listing writer"]]],
  ["Your shop", [["/app/my-shops", "My shops"], ["/app/names", "Shop name ideas"], ai("brand"), ["/app/policy", "Shop privacy policy"], ["/app/profit", "Profit calculator"]]],
  ["Saved", [["/app/history", "AI history"]]],
];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false); // only matters on small screens
  return (
    <>
      <button type="button" className="btn quiet small menu" aria-expanded={open} aria-controls="tools" onClick={() => setOpen(!open)}>{open ? "Close menu" : "All tools"}</button>
      <nav id="tools" aria-label="Tools" data-open={open || undefined}>{GROUPS.map(([group, links]) => (
        <div key={group}><h2>{group}</h2>{links.map(([href, name]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>{name}</Link>)}</div>))}</nav>
    </>
  );
}
