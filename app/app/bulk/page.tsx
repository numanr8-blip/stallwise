import { BulkTool } from "./tool.tsx";

export const metadata = { title: "Bulk keywords" };
export default function Page() {
  return <><header><h1>Bulk keywords</h1><p className="lede">Paste a list to tidy it, remove repeats and see which phrases fit in an Etsy tag. Then score the ones you like.</p></header><BulkTool /></>;
}
