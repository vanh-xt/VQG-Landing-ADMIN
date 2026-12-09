/** API công khai chỉ mở cho địa chỉ web khách (WEB_ORIGINS, cách nhau dấu phẩy) */
export const webOrigins = () => (process.env.WEB_ORIGINS ?? "http://localhost:3000").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);

export function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin");
  if (!o || !webOrigins().includes(o)) return {};
  return { "access-control-allow-origin": o, vary: "Origin", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type" };
}

export const preflight = (req: Request) => new Response(null, { status: 204, headers: cors(req) });
