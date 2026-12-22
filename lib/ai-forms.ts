// What each AI tool asks for. Safe to use in the browser; the prompts are in ai-tools.ts.

export type Field = { name: string; label: string; hint?: string; placeholder?: string; long?: boolean; required?: boolean; options?: string[]; max: number };
export type AiForm = { name: string; lede: string; submit: string; busy: string; caution: string; fields: Field[] };

const TYPES = ["Any type", "Handmade items", "Digital downloads", "Print on demand", "Craft supplies", "Vintage"];
const NOT_DATA = "These are the AI’s suggestions, not Etsy sales data. Check demand and competition yourself before you spend money.";

export const AI_FORMS = {
  niches: {
    name: "Niche ideas", lede: "Get four niches that suit your skills and interests, each with buyers, products and keywords to look up.",
    submit: "Suggest niches", busy: "Thinking, this can take a minute…", caution: NOT_DATA,
    fields: [
      { name: "interests", label: "Your skills and interests", placeholder: "Watercolour, gardening, making spreadsheets", long: true, required: true, max: 2000 },
      { name: "type", label: "What you want to sell", options: TYPES, max: 40 },
      { name: "limits", label: "Budget, time or things to avoid", hint: "Optional", max: 500 },
    ],
  },
  products: {
    name: "Product ideas", lede: "Get six specific products for a niche, with tags and things to watch out for.",
    submit: "Suggest products", busy: "Thinking, this can take a minute…", caution: NOT_DATA,
    fields: [
      { name: "niche", label: "Niche", placeholder: "Gifts for new gardeners", required: true, max: 300 },
      { name: "type", label: "What you want to sell", options: TYPES, max: 40 },
      { name: "notes", label: "Anything else", hint: "Optional. Tools you own, price range, style.", long: true, max: 2000 },
    ],
  },
  brand: {
    name: "Brand builder", lede: "Get a shop title, tagline, colours, story and writing style to use across your shop.",
    submit: "Build my brand", busy: "Working, this can take a minute…", caution: "Edit the story so every word is true. Search for the tagline before you use it, in case someone else already does.",
    fields: [
      { name: "shop", label: "Shop name", required: true, max: 60 },
      { name: "sells", label: "What you sell and who it is for", long: true, required: true, max: 2000 },
      { name: "about", label: "True facts about you and how you work", hint: "Optional. The story uses only what you write here.", long: true, max: 2000 },
      { name: "feel", label: "How it should feel", hint: "Optional", placeholder: "Calm, natural, a little playful", max: 200 },
    ],
  },
  audit: {
    name: "AI listing audit", lede: "Paste a listing and get a buyer’s view of what is unclear or missing, with rewrites. It also shows the fixed-rule grade.",
    submit: "Audit listing", busy: "Reading, this can take a minute…", caution: "The AI reads only the text you paste. It cannot see your photos or your search ranking.",
    fields: [
      { name: "title", label: "Title", required: true, max: 300 },
      { name: "tags", label: "Tags", hint: "Separate with commas.", long: true, max: 1000 },
      { name: "description", label: "Description", long: true, required: true, max: 15000 },
      { name: "price", label: "Price and what is included", hint: "Optional", max: 200 },
    ],
  },
  reviews: {
    name: "Review insights", lede: "Paste reviews to see what buyers praise, what bothers them, and what to do about it.",
    submit: "Find patterns", busy: "Reading the reviews, this can take a minute…", caution: "Quotes are checked against the reviews you pasted, and any that do not match are left out.",
    fields: [
      { name: "product", label: "Product or shop", required: true, max: 100 },
      { name: "reviews", label: "Reviews", hint: "One per line, up to 40,000 characters. Take out buyers’ names first.", long: true, required: true, max: 40000 },
    ],
  },
} satisfies Record<string, AiForm>;

export type AiKind = keyof typeof AI_FORMS;
export const isAiKind = (s: string): s is AiKind => Object.hasOwn(AI_FORMS, s);

/** A display-ready piece of a result. Saved as it is, so old results still open if a prompt changes. */
export type Block = { title: string; text?: string; lists?: { label: string; items: string[] }[]; tags?: string[]; colors?: { name: string; hex: string; use: string }[] };

export function blocksToText(blocks: Block[]): string {
  return blocks.map((b) => [
    b.title,
    b.text,
    b.colors?.map((c) => `- ${c.name} ${c.hex}: ${c.use}`).join("\n"),
    ...(b.lists ?? []).map((l) => `${l.label}\n${l.items.map((i) => `- ${i}`).join("\n")}`),
    b.tags?.length ? `Tags: ${b.tags.join(", ")}` : undefined,
  ].filter(Boolean).join("\n\n")).join("\n\n\n");
}
