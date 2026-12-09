import { requireUser } from "../../../../../../../lib/auth";
import { revisions } from "../../../../../../../lib/content";
import { handle, json } from "../../../../../../../lib/http";

export const GET = handle(async (req: Request, ctx: { params: Promise<{ grp: string; slug: string }> }) => {
  requireUser(req);
  const { grp, slug } = await ctx.params;
  return json({ revisions: revisions(grp, slug) });
});
