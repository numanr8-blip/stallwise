"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/app/my-shops", "My shops"], ["/app/keywords", "Keyword finder"], ["/app/saved", "Saved keywords"], ["/app/listing", "Listing grader"],
  ["/app/shop", "Shop analyser"], ["/app/write", "Listing writer"], ["/app/profit", "Profit calculator"],
] as const;

export function Nav() {
  const path = usePathname();
  return <nav aria-label="Tools">{LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>)}</nav>;
}
