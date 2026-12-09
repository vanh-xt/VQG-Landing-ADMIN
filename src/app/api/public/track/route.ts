import { track } from "../../../../lib/analytics";
import { cors, preflight } from "../../../../lib/cors";
import { clientIp } from "../../../../lib/salt";

/** Web gửi bằng navigator.sendBeacon. Luôn trả 204 (kể cả rác) để không lộ gì cho kẻ dò. */
export async function POST(req: Request) {
  const h = cors(req);
  try {
    const text = await req.text();
    if (text.length <= 2000) track(JSON.parse(text), clientIp(req), req.headers.get("user-agent") ?? "");
  } catch {
    /* bỏ qua */
  }
  return new Response(null, { status: 204, headers: h });
}
export const OPTIONS = preflight;
