import { cors, preflight } from "../../../../lib/cors";
import { HttpError, handle, json, readJson } from "../../../../lib/http";
import { clientIp } from "../../../../lib/salt";
import { submitContact } from "../../../../lib/tickets";

export const POST = handle(async (req: Request) => {
  const h = cors(req);
  try {
    const r = submitContact(await readJson(req, 8_000), clientIp(req));
    return json({ ok: true, id: r.id }, r.created ? 201 : 200, h);
  } catch (e) {
    // lỗi vẫn phải kèm CORS để web đọc được câu báo
    if (e instanceof HttpError) return json({ error: e.message }, e.status, h);
    if (e && typeof e === "object" && "issues" in e) {
      const first = (e as { issues: { message: string }[] }).issues[0]?.message;
      return json({ error: first ?? "Thông tin chưa hợp lệ" }, 400, h);
    }
    throw e;
  }
});
export const OPTIONS = preflight;
