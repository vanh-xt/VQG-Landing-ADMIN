import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, req, cookieOf } from "./helpers";
import { createUser } from "../src/lib/auth";
import { track, rollup, summary, deviceOf } from "../src/lib/analytics";
import { all, run } from "../src/db";
import { vnDay } from "../src/lib/salt";
import * as Track from "../src/app/api/public/track/route";
import * as Login from "../src/app/api/auth/login/route";
import * as Stats from "../src/app/api/admin/stats/route";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const hit = (ip: string, ua: string, body: Record<string, unknown>) =>
  Track.POST(req("/api/public/track", { method: "POST", headers: { origin: "http://localhost:3000", "x-forwarded-for": ip, "user-agent": ua }, body }));

before(() => freshDb());

test("cùng một khách xem 2 trang = 1 khách, 2 lượt xem", async () => {
  assert.equal((await hit("1.1.1.1", CHROME, { path: "/", lang: "vi", ref: "" })).status, 204);
  await hit("1.1.1.1", CHROME, { path: "/tuyen-tham-quan/", lang: "vi", ref: "http://localhost:3000/" });
  await hit("2.2.2.2", IPHONE, { path: "/", lang: "en", ref: "https://www.google.com/search?q=xuan+thuy" });
  const s = summary(7);
  const today = s.days.at(-1)!;
  assert.equal(today.views, 3);
  assert.equal(today.visitors, 2);
});

test("không lưu IP, không lưu đường dẫn đầy đủ của nguồn vào", () => {
  const rows = all<Record<string, string>>("SELECT * FROM pageviews");
  assert.ok(!JSON.stringify(rows).includes("1.1.1.1"));
  assert.ok(rows.some((r) => r.ref === "google.com"));
  assert.ok(!rows.some((r) => r.ref.includes("search")));
  assert.ok(rows.some((r) => r.ref === ""), "chuyển trang trong web = không tính nguồn ngoài");
});

test("bot (theo User-Agent) không được tính", async () => {
  for (const ua of ["Googlebot/2.1 (+http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; bingbot/2.0)", "curl/8.0", "HeadlessChrome/120", ""]) await hit("3.3.3.3", ua, { path: "/" });
  assert.equal(summary(7).days.at(-1)!.views, 3);
});

test("đường dẫn lạ / quá dài bị cắt gọn; body rác bị bỏ qua", async () => {
  await hit("4.4.4.4", CHROME, { path: "/tin-tuc/?utm_source=fb&x=" + "a".repeat(500), lang: "xx" });
  const r = all<{ path: string; lang: string }>("SELECT path, lang FROM pageviews ORDER BY id DESC LIMIT 1")[0];
  assert.equal(r.path, "/tin-tuc/");
  assert.equal(r.lang, "vi");
  assert.equal((await Track.POST(req("/api/public/track", { method: "POST", body: "{rác" }))).status, 204);
  assert.equal((await hit("4.4.4.4", CHROME, { path: "javascript:alert(1)" })).status, 204);
  assert.ok(!all<{ path: string }>("SELECT path FROM pageviews").some((x) => x.path.includes("javascript")));
});

test("thiết bị nhận đúng", () => {
  assert.equal(deviceOf(IPHONE), "mobile");
  assert.equal(deviceOf("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "tablet");
  assert.equal(deviceOf(CHROME), "desktop");
});

test("ngày tính theo giờ Việt Nam: 23:30 UTC đã là hôm sau", () => {
  assert.equal(vnDay(Date.parse("2026-12-09T23:30:00Z")), "2026-12-10");
  assert.equal(vnDay(Date.parse("2026-12-09T16:59:00Z")), "2026-12-09");
});

test("gộp ngày cũ sang daily_stats rồi xoá dữ liệu thô quá 90 ngày, số liệu không đổi", () => {
  const old = Date.now() - 100 * 86_400_000;
  run("INSERT INTO pageviews (day, at, visitor, path, lang, ref, device) VALUES (?, ?, 'v1', '/', 'vi', '', 'desktop'), (?, ?, 'v1', '/ban-do/', 'vi', '', 'desktop')", vnDay(old), old, vnDay(old), old);
  rollup();
  assert.equal(all("SELECT * FROM pageviews WHERE day = ?", vnDay(old)).length, 0);
  const s = summary(120);
  const d = s.days.find((x) => x.day === vnDay(old))!;
  assert.equal(d.views, 2);
  assert.equal(d.visitors, 1);
  assert.equal(summary(7).days.at(-1)!.views, 4, "ngày hôm nay vẫn tính từ dữ liệu thô");
});

test("trang xem nhiều, nguồn vào, thiết bị, ngôn ngữ; API cần đăng nhập", async () => {
  const s = summary(7);
  assert.equal(s.top.path[0].key, "/");
  assert.ok(s.top.ref.some((r) => r.key === "google.com"));
  assert.ok(s.top.device.some((r) => r.key === "mobile"));
  assert.ok(s.top.lang.some((r) => r.key === "en"));
  assert.equal((await Stats.GET(req("/api/admin/stats?days=7"))).status, 401);
  createUser("a@test.vn", "A", "staff", "matkhau-a12");
  const c = cookieOf(await Login.POST(req("/api/auth/login", { method: "POST", body: { email: "a@test.vn", password: "matkhau-a12" } })));
  assert.equal((await Stats.GET(req("/api/admin/stats?days=30", { cookie: c }))).status, 200);
});
