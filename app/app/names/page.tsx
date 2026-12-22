import { NamesTool } from "./tool.tsx";

export const metadata = { title: "Shop name ideas" };
export default function Page() {
  return <><header><h1>Shop name ideas</h1><p className="lede">Every idea fits Etsy’s format: 4 to 20 letters or numbers, with no spaces.</p></header><NamesTool /></>;
}
