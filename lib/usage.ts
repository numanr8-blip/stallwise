import { PLANS, TOOL_LABEL, type PlanId, type Tool } from "./config.ts";
import type { Db } from "./db.ts";
import { UserError } from "./types.ts";

const today = () => new Date().toISOString().slice(0, 10); // resets at midnight UTC

export async function usedToday(db: Db, userId: number, tool: Tool): Promise<number> {
  const row = await db.get("select n from usage where user_id = ? and tool = ? and day = ?", userId, tool, today());
  return (row?.n as number | undefined) ?? 0;
}

/** Takes one unit, runs the work, and gives the unit back if the work fails. */
export async function metered<T>(db: Db, user: { id: number; plan: PlanId }, tool: Tool, work: () => Promise<T>): Promise<T> {
  const limit = PLANS[user.plan].limits[tool];
  const day = today();
  // One statement, so parallel requests cannot both take the last unit.
  const took = await db.run(
    `insert into usage (user_id, tool, day, n) values (?, ?, ?, 1)
     on conflict (user_id, tool, day) do update set n = n + 1 where n < ?`, user.id, tool, day, limit);
  if (!took) throw new UserError(`You have used all ${limit} ${TOOL_LABEL[tool].replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} for today. The count resets at midnight UTC.`);
  try {
    return await work();
  } catch (e) {
    await db.run("update usage set n = n - 1 where user_id = ? and tool = ? and day = ?", user.id, tool, day);
    throw e;
  }
}
