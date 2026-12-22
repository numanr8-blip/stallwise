import { createServer } from "node:http";

const tags = ["walnut watch stand", "Gift For Dad", "this tag is far too long to be allowed", "gift for dad"];
export const ANSWERS: Record<string, unknown> = {
  niches: { niches: [1, 2, 3, 4].map((i) => ({ name: `Niche ${i}`, fit: "Suits you.", buyers: "Gardeners.", products: ["Seed box", "Plant label", "Tool roll"], keywords: tags, risk: "Seasonal.", test: "List two items." })) },
  products: { products: [1, 2, 3, 4, 5, 6].map((i) => ({ name: `Product ${i}`, what: "A box.", different: "Fits packets.", making: "Easy.", watch: "Wood finish.", tags })) },
  shop: { shop_title: "Oak goods for small homes", taglines: ["Made to stay", "Small oak things", "Oak, simply"], colors: [{ name: "Moss", hex: "#2F5D50", use: "Headings" }, { name: "Bad", hex: "red;background:url(x)", use: "x" }], story: "I make oak things.", announcement: "Welcome.", voice_do: ["Be plain"], voice_avoid: ["Hype"], missing: ["Where you work"] },
  title: { verdict: "Mostly clear.", strengths: ["Names the item"], problems: [{ problem: "No size", fix: "Add the size." }], questions: ["How big is it?"], title: "Walnut Watch Stand", opening: "A walnut stand.", tags },
  product: { summary: "Buyers like it.", praise: [{ theme: "Well made", quote: "Lovely   finish" }, { theme: "Fast", quote: "arrived in one day" }], complaints: [{ theme: "Small", quote: null }], actions: ["Show the size"], phrases: ["lovely finish"] },
};

/** Answers like the Messages API. Text in the request picks a failure: RATE, BADKEY, REFUSE, CUTOFF or NOSCHEMA. */
export async function fakeClaude(port = 0) {
  const seen: any[] = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c)).on("end", () => {
      const body = JSON.parse(raw);
      seen.push({ body, headers: req.headers });
      const content: string = body.messages[0].content;
      const send = (status: number, value: unknown) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
      const fail = (status: number, type: string) => send(status, { type: "error", error: { type, message: type } });
      if (content.includes("BADKEY")) return fail(401, "authentication_error");
      if (content.includes("NOCREDIT")) return fail(400, "invalid_request_error");
      const reply = (stop_reason: string, text?: string) => send(200, { id: "msg_1", type: "message", role: "assistant", model: body.model, stop_reason, stop_sequence: null, content: text === undefined ? [] : [{ type: "text", text }], usage: { input_tokens: 1, output_tokens: 1 } });
      if (content.includes("REFUSE")) return reply("refusal");
      if (content.includes("NOSCHEMA")) return reply("schema_enforcement_failed");
      const props = Object.keys(body.output_config.format.schema.properties);
      const kind = props.includes("niches") ? "niches" : props.includes("products") ? "products" : props.includes("taglines") ? "shop" : props.includes("verdict") ? "title" : "product";
      const json = JSON.stringify(ANSWERS[kind]);
      if (content.includes("CUTOFF")) return reply("max_tokens", json.slice(0, 40));
      reply("end_turn", json);
    });
  });
  await new Promise<void>((r) => server.listen(port, "127.0.0.1", r));
  return { seen, url: `http://127.0.0.1:${(server.address() as { port: number }).port}`, close: () => { server.closeAllConnections(); server.close(); } };
}
