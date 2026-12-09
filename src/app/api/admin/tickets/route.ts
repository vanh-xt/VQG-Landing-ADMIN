import { requireUser } from "../../../../lib/auth";
import { handle, json } from "../../../../lib/http";
import { listTickets } from "../../../../lib/tickets";

export const GET = handle(async (req: Request) => {
  const u = requireUser(req);
  const s = new URL(req.url).searchParams;
  const assignee = s.get("assignee") === "me" ? String(u.id) : s.get("assignee") ?? undefined;
  return json(listTickets({ status: s.get("status") ?? undefined, kind: s.get("kind") ?? undefined, q: s.get("q") ?? undefined, from: s.get("from") ?? undefined, to: s.get("to") ?? undefined, assignee, page: Number(s.get("page")) || 1 }));
});
