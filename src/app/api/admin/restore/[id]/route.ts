import { requireUser } from "../../../../../lib/auth";
import { restore } from "../../../../../lib/content";
import { handle, json } from "../../../../../lib/http";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const u = requireUser(req);
  return json(restore(Number((await ctx.params).id), u.id));
});
