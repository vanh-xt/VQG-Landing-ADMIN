import { requireUser } from "../../../../../lib/auth";
import { fieldsOf, listItems, saveItem } from "../../../../../lib/content";
import { handle, json, readJson } from "../../../../../lib/http";

type Ctx = { params: Promise<{ grp: string }> };

export const GET = handle(async (req: Request, ctx: Ctx) => {
  requireUser(req);
  const { grp } = await ctx.params;
  fieldsOf(grp, "");
  return json({ items: listItems(grp) });
});

export const POST = handle(async (req: Request, ctx: Ctx) => {
  const u = requireUser(req);
  const { grp } = await ctx.params;
  const b = (await readJson(req, 2_000_000)) as { slug?: string; data?: unknown; en?: unknown; visible?: boolean };
  const it = saveItem(grp, { slug: b.slug, data: b.data, en: b.en, visible: b.visible }, u.id);
  return json(it, 201);
});
