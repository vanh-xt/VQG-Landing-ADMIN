import { requireUser } from "../../../../../lib/auth";
import { handle, json, readJson } from "../../../../../lib/http";
import { deleteMedia, updateMedia, usedBy } from "../../../../../lib/media";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (req: Request, ctx: Ctx) => {
  requireUser(req);
  return json({ usedBy: usedBy((await ctx.params).id) });
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  requireUser(req);
  const b = (await readJson(req, 5000)) as { alt?: string; author?: string };
  updateMedia((await ctx.params).id, String(b.alt ?? ""), String(b.author ?? ""));
  return json({ ok: true });
});

export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  requireUser(req);
  deleteMedia((await ctx.params).id);
  return json({ ok: true });
});
