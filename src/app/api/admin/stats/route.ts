import { summary } from "../../../../lib/analytics";
import { requireUser } from "../../../../lib/auth";
import { handle, json } from "../../../../lib/http";

export const GET = handle(async (req: Request) => {
  requireUser(req);
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 30));
  return json(summary(days));
});
