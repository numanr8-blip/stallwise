import { ProfitTool } from "./tool.tsx";

export const metadata = { title: "Profit calculator" };
export default function Page() {
  return <><header><h1>Profit calculator</h1><p className="lede">Per order, in your own currency. Check the rates against Etsy’s fee page for your country.</p></header><ProfitTool /></>;
}
