import type { DatabaseSync } from "node:sqlite";
import { PLANS, TOOL_LABEL, type PlanId, type Tool } from "./config.ts";
import { UserError } from "./types.ts";

const today = () => new Date().toISOString().slice(0, 10); // resets at midnight UTC

export function usedToday(db: DatabaseSync, userId: number, tool: Tool): number {
  const row = db.prepare("select n from usage where user_id = ? and tool = ? and day = ?").get(userId, tool, today());
  return (row?.n as number | undefined) ?? 0;
}

/** Takes one unit, runs the work, and gives the unit back if the work fails. */
export async function metered<T>(db: DatabaseSync, user: { id: number; plan: PlanId }, tool: Tool, work: () => Promise<T>): Promise<T> {
  const limit = PLANS[user.plan].limits[tool];
  const day = today();
  // One statement, so parallel requests cannot both take the last unit.
  const took = db.prepare(
    `insert into usage (user_id, tool, day, n) values (?, ?, ?, 1)
     on conflict (user_id, tool, day) do update set n = n + 1 where n < ?`,
  ).run(user.id, tool, day, limit);
  if (!took.changes) throw new UserError(`You have used all ${limit} ${TOOL_LABEL[tool].toLowerCase()} for today. The count resets at midnight UTC.`);
  try {
    return await work();
  } catch (e) {
    db.prepare("update usage set n = n - 1 where user_id = ? and tool = ? and day = ?").run(user.id, tool, day);
    throw e;
  }
}
