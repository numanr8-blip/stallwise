import { KeywordTool } from "./tool.tsx";

export const metadata = { title: "Keyword finder" };
export default function Page() {
  return <><header><h1>Keyword finder</h1><p className="lede">Enter a phrase a buyer would type. Longer, more specific phrases are usually easier to rank for.</p></header><KeywordTool /></>;
}
