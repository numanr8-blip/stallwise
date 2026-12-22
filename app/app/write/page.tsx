import { WriteTool } from "./tool.tsx";

export const maxDuration = 300; // the AI can take a minute or two
export const metadata = { title: "Listing writer" };
export default function Page() {
  return <><header><h1>Listing writer</h1><p className="lede">Give the facts and get a title, tags and description to edit. Nothing is published to Etsy.</p></header><WriteTool /></>;
}
