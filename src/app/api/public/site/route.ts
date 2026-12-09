import { buildSite } from "../../../../lib/site";
import { handle, json } from "../../../../lib/http";
import { cors, preflight } from "../../../../lib/cors";

export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request) => {
  const lang = new URL(req.url).searchParams.get("lang") === "en" ? "en" : "vi";
  return json(buildSite(lang), 200, { ...cors(req), "cache-control": "no-store" });
});
export const OPTIONS = preflight;
