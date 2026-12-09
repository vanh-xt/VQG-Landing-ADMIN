import { requireUser } from "../../../../../../lib/auth";
import { deleteItem, fieldsOf, getItem, saveItem, setVisible } from "../../../../../../lib/content";
import { HttpError, handle, json, readJson } from "../../../../../../lib/http";
import { PAGE_GRP, SETTINGS_GRP } from "../../../../../../shared/groups";

type Ctx = { params: Promise<{ grp: string; slug: string }> };

export const GET = handle(async (req: Request, ctx: Ctx) => {
  requireUser(req);
  const { grp, slug } = await ctx.params;
  fieldsOf(grp, slug);
  const it = getItem(grp, slug);
  if (!it) throw new HttpError(404, "Không có bài này");
  return json(it);
});

export const PUT = handle(async (req: Request, ctx: Ctx) => {
  const u = requireUser(req);
  const { grp, slug } = await ctx.params;
  const b = (await readJson(req, 2_000_000)) as { data?: unknown; en?: unknown; visible?: boolean; version?: number };
  const single = grp === PAGE_GRP || grp === SETTINGS_GRP;
  // Trang / cài đặt chưa từng lưu: lần lưu đầu tạo mới
  const version = single && !getItem(grp, slug) ? undefined : typeof b.version === "number" ? b.version : -1;
  return json(saveItem(grp, { slug, data: b.data, en: b.en, visible: b.visible, version }, u.id));
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const u = requireUser(req);
  const { grp, slug } = await ctx.params;
  const b = (await readJson(req, 1000)) as { visible?: unknown };
  if (typeof b.visible !== "boolean") throw new HttpError(400, "Thiếu visible");
  return json(setVisible(grp, slug, b.visible, u.id));
});

export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  const u = requireUser(req);
  const { grp, slug } = await ctx.params;
  deleteItem(grp, slug, u.id);
  return json({ ok: true });
});
