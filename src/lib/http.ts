/** Tiện ích cho route handler: lỗi có mã HTTP, trả JSON, đọc body có giới hạn */
export class HttpError extends Error {
  constructor(public status: number, message: string, public extra?: Record<string, unknown>) {
    super(message);
  }
}

export const json = (data: unknown, status = 200, headers?: HeadersInit) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });

/** Bọc handler: HttpError → JSON lỗi đúng mã, lỗi lạ → 500 (không lộ chi tiết) */
export function handle<A extends unknown[]>(fn: (...a: A) => Promise<Response> | Response) {
  return async (...a: A): Promise<Response> => {
    try {
      return await fn(...a);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      if (e && typeof e === "object" && "issues" in e) return json({ error: "Dữ liệu không hợp lệ", issues: (e as { issues: unknown }).issues }, 400);
      console.error(e);
      return json({ error: "Lỗi máy chủ" }, 500);
    }
  };
}

export async function readJson(req: Request, maxBytes = 1_000_000): Promise<unknown> {
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, "Dữ liệu quá lớn");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "JSON không hợp lệ");
  }
}

export function getCookie(req: Request, name: string) {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return undefined;
}

/** Chặn gửi chéo trang: thao tác ghi của khu quản trị phải đến từ chính khu quản trị */
export function sameOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (!origin) return; // công cụ dòng lệnh / test không gửi Origin; cookie SameSite=Lax vẫn chặn trình duyệt lạ
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host || new URL(origin).host !== host) throw new HttpError(403, "Sai nguồn gửi");
}
