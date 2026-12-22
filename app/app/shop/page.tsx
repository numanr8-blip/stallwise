import { ShopTool } from "./tool.tsx";

export const metadata = { title: "Shop analyser" };
export default function Page() {
  return <><header><h1>Shop analyser</h1><p className="lede">Look up your own shop or one you compete with.</p></header><ShopTool /></>;
}
