import { z } from "zod";
import { requireUser } from "../../../../../lib/auth";
import { HttpError, handle, json, readJson } from "../../../../../lib/http";
import { STATUSES, assign, changeStatus, getTicket } from "../../../../../lib/tickets";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (req: Request, ctx: Ctx) => {
  requireUser(req);
  const t = getTicket(Number((await ctx.params).id));
  if (!t) throw new HttpError(404, "Không có đơn này");
  return json(t);
});

const Patch = z.object({ status: z.enum(STATUSES).optional(), note: z.string().max(2000).optional(), assignee: z.number().int().nullable().optional() });

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const u = requireUser(req);
  const id = Number((await ctx.params).id);
  const b = Patch.parse(await readJson(req, 10_000));
  if (b.assignee !== undefined) assign(id, b.assignee, u.id);
  if (b.status) changeStatus(id, b.status, u.id, b.note ?? "");
  return json(getTicket(id));
});
