import { SESSION_COOKIE, clearCookie, logout } from "../../../../lib/auth";
import { getCookie, handle, json } from "../../../../lib/http";

export const POST = handle(async (req: Request) => {
  logout(getCookie(req, SESSION_COOKIE));
  return json({ ok: true }, 200, { "set-cookie": clearCookie });
});
