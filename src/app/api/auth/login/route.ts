import { login, sessionCookie } from "../../../../lib/auth";
import { handle, json, readJson, HttpError } from "../../../../lib/http";

export const POST = handle(async (req: Request) => {
  const b = (await readJson(req, 10_000)) as { email?: unknown; password?: unknown };
  if (typeof b?.email !== "string" || typeof b?.password !== "string") throw new HttpError(400, "Thiếu email hoặc mật khẩu");
  const token = login(b.email, b.password);
  return json({ ok: true }, 200, { "set-cookie": sessionCookie(token) });
});
