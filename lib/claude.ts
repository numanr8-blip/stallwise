import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { UserError } from "./types.ts";

export const aiReady = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

const FAILED = "The AI could not finish this one. Your allowance was not used. Try again, or reword what you entered.";

/** One question, one answer in the given shape. Every failure becomes a UserError, so callers can refund the allowance. */
export async function askClaude<S extends z.ZodType>(schema: S, system: string, content: string): Promise<z.output<S>> {
  if (!aiReady()) throw new UserError("The AI tools need a Claude API key. Add ANTHROPIC_API_KEY on the server.");
  let res;
  try {
    const client = new Anthropic({ timeout: 120_000, maxRetries: 1 });
    res = await client.beta.messages.parse({
      model: "claude-opus-5-6",
      max_tokens: 16000,
      system,
      output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
      // If a safety classifier declines the request, the API retries it on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content }],
    });
  } catch (e) {
    console.error("Claude request failed", e);
    if (e instanceof Anthropic.AuthenticationError) throw new UserError("The Claude API key was rejected. Check ANTHROPIC_API_KEY on the server.");
    if (e instanceof Anthropic.RateLimitError) throw new UserError("The AI is busy. Try again in a minute.");
    // Anthropic reports an empty balance as a bad request, which is the likeliest setup problem.
    if (e instanceof Anthropic.BadRequestError) throw new UserError("Claude refused the request. Check that your Anthropic account has credit. Your allowance was not used.");
    throw new UserError(FAILED);
  }
  if (res.stop_reason !== "end_turn" || !res.parsed_output) {
    console.error("Claude stopped early", res.stop_reason);
    throw new UserError(FAILED);
  }
  return res.parsed_output;
}
