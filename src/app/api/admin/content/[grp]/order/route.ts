import { z } from "zod";
import { requireUser } from "../../../../../../lib/auth";
import { reorder } from "../../../../../../lib/content";
import { handle, json, readJson } from "../../../../../../lib/http";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ grp: string }> }) => {
  requireUser(req);
  const { grp } = await ctx.params;
  const { slugs } = z.object({ slugs: z.array(z.string().max(100)).max(2000) }).parse(await readJson(req, 200_000));
  reorder(grp, slugs);
  return json({ ok: true });
});
