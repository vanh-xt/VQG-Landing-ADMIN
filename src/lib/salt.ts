/** Muối đổi mỗi ngày (theo giờ Việt Nam) để băm IP: không lưu IP, qua ngày không nối được lượt cũ với lượt mới */
import { randomBytes } from "node:crypto";
import { one, run } from "../db";

export const vnDay = (t = Date.now()) => new Date(t + 7 * 3600_000).toISOString().slice(0, 10);

export function dailySalt(now = Date.now()) {
  const day = vnDay(now);
  const r = one<{ salt: string }>("SELECT salt FROM salts WHERE day = ?", day);
  if (r) return r.salt;
  const salt = randomBytes(16).toString("hex");
  run("INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)", day, salt);
  run("DELETE FROM salts WHERE day < ?", vnDay(now - 3 * 86_400_000));
  return one<{ salt: string }>("SELECT salt FROM salts WHERE day = ?", day)!.salt;
}

/** IP khách: sau proxy thì lấy từ x-forwarded-for (phần tử đầu) */
export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "local").trim();
}
