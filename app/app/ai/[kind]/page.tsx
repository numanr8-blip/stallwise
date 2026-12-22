import { notFound } from "next/navigation";
import { AI_FORMS, isAiKind } from "../../../../lib/ai-forms.ts";
import { aiReady } from "../../../../lib/claude.ts";
import { AiTool } from "./tool.tsx";

export const maxDuration = 300; // the AI can take a minute or two

type Props = { params: Promise<{ kind: string }> };

export async function generateMetadata({ params }: Props) {
  const { kind } = await params;
  return { title: isAiKind(kind) ? AI_FORMS[kind].name : "Not found" };
}

export default async function Page({ params }: Props) {
  const { kind } = await params;
  if (!isAiKind(kind)) notFound();
  const { name, lede } = AI_FORMS[kind];
  return (
    <>
      <header><h1>{name}</h1><p className="lede">{lede}</p></header>
      {!aiReady() && <p className="banner"><strong>Not switched on yet.</strong> This tool needs a Claude API key, which Anthropic charges for by use. Add it to the server as <code>ANTHROPIC_API_KEY</code>.</p>}
      <AiTool key={kind} kind={kind} ready={aiReady()} />
    </>
  );
}
