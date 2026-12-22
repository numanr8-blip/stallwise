import { AI_FORMS, isAiKind, type AiKind, type Block } from "./ai-forms.ts";
import type { Db } from "./db.ts";

export const KEEP = 50; // newest results kept per user

export type SavedResult = { id: number; kind: AiKind; title: string; blocks: Block[]; createdAt: number };

export async function saveResult(db: Db, userId: number, kind: AiKind, input: Record<string, string>, blocks: Block[]) {
  const first = input[AI_FORMS[kind].fields[0]!.name] ?? "";
  const title = first.replace(/\s+/g, " ").slice(0, 80) || AI_FORMS[kind].name;
  await db.batch([
    ["insert into ai_results (user_id, kind, title, blocks, created_at) values (?, ?, ?, ?, ?)", userId, kind, title, JSON.stringify(blocks), Math.floor(Date.now() / 1000)],
    ["delete from ai_results where user_id = ? and id not in (select id from ai_results where user_id = ? order by id desc limit ?)", userId, userId, KEEP],
  ]);
}

export async function listResults(db: Db, userId: number): Promise<SavedResult[]> {
  return (await db.all("select id, kind, title, blocks, created_at from ai_results where user_id = ? order by id desc", userId))
    .filter((r) => isAiKind(r.kind as string))
    .map((r) => ({ id: r.id as number, kind: r.kind as AiKind, title: r.title as string, blocks: JSON.parse(r.blocks as string) as Block[], createdAt: r.created_at as number }));
}

export const removeResult = (db: Db, userId: number, id: number) => db.run("delete from ai_results where user_id = ? and id = ?", userId, id);
