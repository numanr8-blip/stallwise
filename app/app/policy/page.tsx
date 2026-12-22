import { PolicyTool } from "./tool.tsx";

export const metadata = { title: "Shop privacy policy" };
export default function Page() {
  return <><header><h1>Shop privacy policy</h1><p className="lede">Write a privacy policy for your own Etsy shop. What you type here stays in your browser.</p></header>
    <p className="banner">This is a starting draft, not legal advice. Remove anything that is not true for your shop, and check it against the law where you live.</p>
    <PolicyTool today={new Date().toISOString().slice(0, 10)} /></>;
}
