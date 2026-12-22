import { ListingTool } from "./tool.tsx";

export const metadata = { title: "Listing grader" };
export default function Page() {
  return <><header><h1>Listing grader</h1><p className="lede">Grades come from fixed rules, so the same listing always gets the same grade.</p></header><ListingTool /></>;
}
