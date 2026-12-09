import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeDb, db } from "../src/db";

/** Mỗi file test một CSDL trống mới */
export function freshDb() {
  closeDb();
  const dir = mkdtempSync(join(tmpdir(), "webadmin-test-"));
  process.env.ADMIN_DB = join(dir, "test.db");
  process.env.STORAGE_DIR = join(dir, "storage");
  db();
  return dir;
}

export function req(url: string, init: Omit<RequestInit, "body"> & { cookie?: string; body?: unknown } = {}) {
  const { cookie, body, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (cookie) headers.set("cookie", cookie);
  if (body !== undefined && typeof body !== "string" && !(body instanceof FormData)) headers.set("content-type", "application/json");
  return new Request("http://localhost:3001" + url, {
    ...rest,
    headers,
    body: body === undefined ? undefined : typeof body === "string" || body instanceof FormData ? (body as BodyInit) : JSON.stringify(body),
  });
}

/** Lấy "wa_session=..." từ Set-Cookie để gửi tiếp */
export const cookieOf = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
