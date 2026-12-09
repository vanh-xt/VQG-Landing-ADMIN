/**
 * Đếm khách truy cập web, không cookie, không lưu IP.
 *   visitor = băm(IP + trình duyệt + muối của ngày) → cùng người trong một ngày = một khách; qua ngày khác không nối lại được.
 * Dữ liệu thô giữ 90 ngày; ngày đã qua được gộp vào daily_stats (giữ mãi).
 */
import { createHash } from "node:crypto";
import { all, db, one, run, tx } from "../db";
import { dailySalt, vnDay } from "./salt";
import { kvGet, kvSet } from "./content";
import { webOrigins } from "./cors";

const KEEP_DAYS = 90;
const BOT = /bot|crawl|spider|slurp|curl|wget|python|httpclient|headless|lighthouse|preview|facebookexternalhit|monitor|axios|go-http|java\//i;
const DIMS = ["path", "ref", "device", "lang"] as const;
type Dim = (typeof DIMS)[number];

export function deviceOf(ua: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android/i.test(ua)) return "mobile";
  return "desktop";
}

function cleanPath(p: unknown): string | null {
  if (typeof p !== "string" || !p.startsWith("/") || p.startsWith("//")) return null;
  const path = p.split(/[?#]/)[0].slice(0, 200);
  return /^\/[\w\-./%~]*$/.test(path) ? path : null;
}

function cleanRef(r: unknown): string {
  if (typeof r !== "string" || !r) return "";
  try {
    const u = new URL(r);
    if (!/^https?:$/.test(u.protocol)) return "";
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    // chuyển trang trong chính web khách thì không phải nguồn vào
    if (webOrigins().some((o) => new URL(o).hostname.replace(/^www\./, "") === host)) return "";
    return host.slice(0, 100);
  } catch {
    return "";
  }
}

export function track(body: unknown, ip: string, ua: string, now = Date.now()) {
  if (!ua || BOT.test(ua)) return false;
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const path = cleanPath(b.path);
  if (!path) return false;
  const visitor = createHash("sha256").update(`${ip}|${ua}|${dailySalt(now)}`).digest("hex").slice(0, 24);
  run(
    "INSERT INTO pageviews (day, at, visitor, path, lang, ref, device) VALUES (?, ?, ?, ?, ?, ?, ?)",
    vnDay(now), now, visitor, path, b.lang === "en" ? "en" : "vi", cleanRef(b.ref), deviceOf(ua),
  );
  maybeRollup(now);
  return true;
}

/** Gộp mọi ngày đã qua vào daily_stats, xoá dữ liệu thô quá 90 ngày */
export function rollup(now = Date.now()) {
  const today = vnDay(now);
  tx(db(), () => {
    const days = all<{ day: string }>("SELECT DISTINCT day FROM pageviews WHERE day < ?", today).map((r) => r.day);
    for (const day of days) {
      run("DELETE FROM daily_stats WHERE day = ?", day);
      run("INSERT INTO daily_stats (day, dim, key, views, visitors) SELECT day, 'total', '', COUNT(*), COUNT(DISTINCT visitor) FROM pageviews WHERE day = ? GROUP BY day", day);
      for (const d of DIMS) run(`INSERT INTO daily_stats (day, dim, key, views, visitors) SELECT day, '${d}', ${d}, COUNT(*), COUNT(DISTINCT visitor) FROM pageviews WHERE day = ? GROUP BY ${d}`, day);
    }
    run("DELETE FROM pageviews WHERE day < ?", vnDay(now - KEEP_DAYS * 86_400_000));
  });
  kvSet("rollup-at", now);
}

function maybeRollup(now: number) {
  const last = kvGet<number>("rollup-at") ?? 0;
  if (now - last > 3600_000) rollup(now);
}

export type Row = { key: string; views: number; visitors: number };

/** Số liệu N ngày gần nhất (tính cả hôm nay) */
export function summary(daysBack: number, now = Date.now()) {
  maybeRollup(now);
  const days = Array.from({ length: daysBack }, (_, i) => vnDay(now - (daysBack - 1 - i) * 86_400_000));
  const from = days[0];
  // ngày còn dữ liệu thô thì tính từ thô (chính xác), không còn thì lấy bản gộp
  const raw = new Map(all<{ day: string; views: number; visitors: number }>("SELECT day, COUNT(*) views, COUNT(DISTINCT visitor) visitors FROM pageviews WHERE day >= ? GROUP BY day", from).map((r) => [r.day, r]));
  const agg = new Map(all<{ day: string; views: number; visitors: number }>("SELECT day, views, visitors FROM daily_stats WHERE dim = 'total' AND day >= ?", from).map((r) => [r.day, r]));
  const series = days.map((day) => ({ day, views: raw.get(day)?.views ?? agg.get(day)?.views ?? 0, visitors: raw.get(day)?.visitors ?? agg.get(day)?.visitors ?? 0 }));
  const rawDays = [...raw.keys()];
  const top = Object.fromEntries(
    DIMS.map((d: Dim) => {
      const m = new Map<string, Row>();
      for (const r of all<Row>(`SELECT ${d} key, COUNT(*) views, COUNT(DISTINCT visitor || day) visitors FROM pageviews WHERE day >= ? GROUP BY ${d}`, from)) m.set(r.key, r);
      const ph = rawDays.map(() => "?").join(",");
      for (const r of all<Row>(`SELECT key, SUM(views) views, SUM(visitors) visitors FROM daily_stats WHERE dim = ? AND day >= ? ${rawDays.length ? `AND day NOT IN (${ph})` : ""} GROUP BY key`, d, from, ...rawDays)) {
        const cur = m.get(r.key) ?? { key: r.key, views: 0, visitors: 0 };
        m.set(r.key, { key: r.key, views: cur.views + r.views, visitors: cur.visitors + r.visitors });
      }
      return [d, [...m.values()].sort((a, b) => b.views - a.views).slice(0, d === "path" ? 15 : 10)];
    }),
  ) as Record<Dim, Row[]>;
  const totals = series.reduce((a, d) => ({ views: a.views + d.views, visitors: a.visitors + d.visitors }), { views: 0, visitors: 0 });
  const live = one<{ n: number }>("SELECT COUNT(DISTINCT visitor) n FROM pageviews WHERE at > ?", now - 5 * 60_000)!.n;
  return { days: series, totals, top, live };
}
