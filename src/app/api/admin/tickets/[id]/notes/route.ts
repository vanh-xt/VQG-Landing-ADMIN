import { requireUser } from "../../../../../../lib/auth";
import { handle, json, readJson } from "../../../../../../lib/http";
import { addNote } from "../../../../../../lib/tickets";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const u = requireUser(req);
  const b = (await readJson(req, 10_000)) as { note?: unknown };
  addNote(Number((await ctx.params).id), String(b.note ?? ""), u.id);
  return json({ ok: true }, 201);
});
