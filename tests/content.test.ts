import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, req, cookieOf } from "./helpers";
import { WEB_DATA } from "../scripts/web-data";
import { seedFromWeb } from "../src/lib/seed";
import { buildSite } from "../src/lib/site";
import { createUser } from "../src/lib/auth";
import * as Login from "../src/app/api/auth/login/route";
import * as List from "../src/app/api/admin/content/[grp]/route";
import * as One from "../src/app/api/admin/content/[grp]/[slug]/route";
import * as Order from "../src/app/api/admin/content/[grp]/order/route";
import * as History from "../src/app/api/admin/content/[grp]/[slug]/history/route";
import * as Restore from "../src/app/api/admin/restore/[id]/route";

let cookie = "";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const P = (o: Record<string, string>) => ({ params: Promise.resolve(o) as Promise<any> });
const photo = { id: "18643030", alt: "Chòi quan sát", author: "A" };
const route = (title: string) => ({ title, titleItalic: "thử", summary: "Tóm tắt", duration: "2 giờ", transport: "Thuyền", season: "Mùa đông", photo, schedule: [{ time: "07:00", text: "Xuất phát" }] });

before(async () => {
  freshDb();
  seedFromWeb(WEB_DATA);
  createUser("nv@test.vn", "Nhân viên", "staff", "matkhau-nv1");
  cookie = cookieOf(await Login.POST(req("/api/auth/login", { method: "POST", body: { email: "nv@test.vn", password: "matkhau-nv1" } })));
});

test("chưa đăng nhập không đọc được danh sách", async () => {
  assert.equal((await List.GET(req("/api/admin/content/tin-tuc"), P({ grp: "tin-tuc" }))).status, 401);
});

test("tạo tuyến mới: slug tự sinh từ tên tiếng Việt, ra API công khai kèm bản Anh", async () => {
  const r = await List.POST(req("/api/admin/content/tuyen-tham-quan", { method: "POST", cookie, body: { data: route("Đường đê Cồn Lu"), en: { title: "Con Lu dyke" } } }), P({ grp: "tuyen-tham-quan" }));
  assert.equal(r.status, 201);
  const it = (await r.json()) as { slug: string; version: number };
  assert.equal(it.slug, "duong-de-con-lu");
  assert.ok(buildSite("vi").routes.some((x) => x.slug === "duong-de-con-lu"));
  const en = buildSite("en").routes.find((x) => x.slug === "duong-de-con-lu")!;
  assert.equal(en.title, "Con Lu dyke");
  assert.equal(en.summary, "Tóm tắt", "ô Anh trống thì dùng tiếng Việt");
});

test("slug trùng → 409", async () => {
  const r = await List.POST(req("/api/admin/content/tuyen-tham-quan", { method: "POST", cookie, body: { data: route("Đường đê Cồn Lu") } }), P({ grp: "tuyen-tham-quan" }));
  assert.equal(r.status, 409);
});

test("thiếu ô bắt buộc hoặc ô quá dài → 400 kèm câu báo", async () => {
  const r1 = await List.POST(req("/api/admin/content/tuyen-tham-quan", { method: "POST", cookie, body: { data: { ...route("x"), title: "" } } }), P({ grp: "tuyen-tham-quan" }));
  assert.equal(r1.status, 400);
  const r2 = await List.POST(req("/api/admin/content/tuyen-tham-quan", { method: "POST", cookie, body: { data: route("a".repeat(200)) } }), P({ grp: "tuyen-tham-quan" }));
  assert.equal(r2.status, 400);
  assert.match(JSON.stringify(await r2.json()), /dài quá/);
});

test("nhóm lạ → 400; ảnh javascript: bị chặn", async () => {
  assert.equal((await List.POST(req("/api/admin/content/abc", { method: "POST", cookie, body: { data: {} } }), P({ grp: "abc" }))).status, 400);
  const r = await List.POST(req("/api/admin/content/tuyen-tham-quan", { method: "POST", cookie, body: { data: { ...route("Ảnh xấu"), photo: { id: "javascript:alert(1)", alt: "", author: "" } } } }), P({ grp: "tuyen-tham-quan" }));
  assert.equal(r.status, 400);
});

test("sửa đúng version → 200; version cũ (tab khác) → 409, không ghi đè", async () => {
  const g = P({ grp: "tuyen-tham-quan", slug: "duong-de-con-lu" });
  const cur = (await (await One.GET(req("/api/admin/content/tuyen-tham-quan/duong-de-con-lu", { cookie }), g)).json()) as { version: number; data: Record<string, unknown> };
  const a = await One.PUT(req("/x", { method: "PUT", cookie, body: { data: { ...cur.data, duration: "3 giờ" }, version: cur.version } }), g);
  assert.equal(a.status, 200);
  const b = await One.PUT(req("/x", { method: "PUT", cookie, body: { data: { ...cur.data, duration: "9 giờ" }, version: cur.version } }), g);
  assert.equal(b.status, 409);
  assert.equal(buildSite("vi").routes.find((x) => x.slug === "duong-de-con-lu")!.duration, "3 giờ");
});

test("ẩn → biến khỏi web; hiện lại → có lại", async () => {
  const g = P({ grp: "tuyen-tham-quan", slug: "duong-de-con-lu" });
  assert.equal((await One.PATCH(req("/x", { method: "PATCH", cookie, body: { visible: false } }), g)).status, 200);
  assert.ok(!buildSite("vi").routes.some((x) => x.slug === "duong-de-con-lu"));
  await One.PATCH(req("/x", { method: "PATCH", cookie, body: { visible: true } }), g);
  assert.ok(buildSite("vi").routes.some((x) => x.slug === "duong-de-con-lu"));
});

test("đổi thứ tự hai tuyến → web đổi theo", async () => {
  const before = buildSite("vi").routes.map((r) => r.slug);
  const swapped = [before[1], before[0], ...before.slice(2)];
  assert.equal((await Order.POST(req("/x", { method: "POST", cookie, body: { slugs: swapped } }), P({ grp: "tuyen-tham-quan" }))).status, 200);
  assert.deepEqual(buildSite("vi").routes.map((r) => r.slug), swapped);
  assert.equal((await Order.POST(req("/x", { method: "POST", cookie, body: { slugs: swapped.slice(1) } }), P({ grp: "tuyen-tham-quan" }))).status, 409);
});

test("xoá rồi khôi phục từ lịch sử", async () => {
  const g = P({ grp: "tuyen-tham-quan", slug: "duong-de-con-lu" });
  assert.equal((await One.DELETE(req("/x", { method: "DELETE", cookie }), g)).status, 200);
  assert.ok(!buildSite("vi").routes.some((x) => x.slug === "duong-de-con-lu"));
  const h = (await (await History.GET(req("/x", { cookie }), g)).json()) as { revisions: { id: number; action: string }[] };
  assert.equal(h.revisions[0].action, "delete");
  const upd = h.revisions.find((r) => r.action === "update")!;
  assert.equal((await Restore.POST(req("/x", { method: "POST", cookie }), P({ id: String(upd.id) }))).status, 200);
  assert.equal(buildSite("vi").routes.find((x) => x.slug === "duong-de-con-lu")!.duration, "3 giờ");
});

test("trang: lưu tiêu đề trang Tin tức → ra pages; trang lạ → 400; không xoá được trang", async () => {
  const g = P({ grp: "trang-web", slug: "tin-tuc" });
  const r = await One.PUT(req("/x", { method: "PUT", cookie, body: { data: { title1: "Tin mới" }, en: { title1: "Latest" } } }), g);
  assert.equal(r.status, 200);
  assert.equal(buildSite("vi").pages["tin-tuc"].title1, "Tin mới");
  assert.equal(buildSite("en").pages["tin-tuc"].title1, "Latest");
  assert.equal((await One.PUT(req("/x", { method: "PUT", cookie, body: { data: {} } }), P({ grp: "trang-web", slug: "khong-co" }))).status, 400);
  assert.equal((await One.DELETE(req("/x", { method: "DELETE", cookie }), g)).status, 400);
});

test("trang dịch vụ: đổi tiêu đề trang Lưu trú → servicePages đổi theo", async () => {
  await One.PUT(req("/x", { method: "PUT", cookie, body: { data: { title1: "Chỗ nghỉ", lead: "" } } }), P({ grp: "trang-web", slug: "luu-tru" }));
  assert.equal(buildSite("vi").servicePages["luu-tru"]?.title, "Chỗ nghỉ");
});

test("cài đặt chung: sửa hotline → API đổi", async () => {
  const g = P({ grp: "cai-dat", slug: "chung" });
  const cur = (await (await One.GET(req("/x", { cookie }), g)).json()) as { version: number; data: { site: Record<string, unknown> } };
  const r = await One.PUT(req("/x", { method: "PUT", cookie, body: { data: { ...cur.data, site: { ...cur.data.site, hotline: "1900 1234" } }, version: cur.version } }), g);
  assert.equal(r.status, 200);
  assert.equal(buildSite("vi").site?.hotline, "1900 1234");
});
