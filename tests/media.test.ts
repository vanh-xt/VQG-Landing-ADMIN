import { test, before } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { freshDb, req, cookieOf } from "./helpers";
import { createUser } from "../src/lib/auth";
import { saveItem } from "../src/lib/content";
import { buildSite } from "../src/lib/site";
import { WEB_DATA } from "../scripts/web-data";
import { seedFromWeb } from "../src/lib/seed";
import * as Login from "../src/app/api/auth/login/route";
import * as Media from "../src/app/api/admin/media/route";
import * as MediaOne from "../src/app/api/admin/media/[id]/route";
import * as PublicFile from "../src/app/api/media/[id]/route";

let cookie = "";
const P = (id: string) => ({ params: Promise.resolve({ id }) });
const png = () => sharp({ create: { width: 3000, height: 1500, channels: 3, background: "#7e9a63" } }).png().toBuffer();
const form = (buf: Buffer | Uint8Array, name: string, type: string, extra: Record<string, string> = { alt: "Bãi bồi lúc triều rút", author: "VQG Xuân Thủy" }) => {
  const f = new FormData();
  f.set("file", new File([new Uint8Array(buf)], name, { type }));
  for (const [k, v] of Object.entries(extra)) f.set(k, v);
  return f;
};
const upload = (f: FormData) => Media.POST(req("/api/admin/media", { method: "POST", cookie, body: f }));

before(async () => {
  freshDb();
  seedFromWeb(WEB_DATA);
  createUser("nv@test.vn", "NV", "staff", "matkhau-nv1");
  cookie = cookieOf(await Login.POST(req("/api/auth/login", { method: "POST", body: { email: "nv@test.vn", password: "matkhau-nv1" } })));
});

let id = "";
test("tải PNG lên → nén WebP, rộng tối đa 2400px, trả về ảnh dùng được ngay", async () => {
  const r = await upload(form(await png(), "bai-boi.png", "image/png"));
  assert.equal(r.status, 201);
  const m = (await r.json()) as { id: string; photo: { id: string; alt: string }; width: number; mime: string };
  assert.equal(m.mime, "image/webp");
  assert.equal(m.width, 2400);
  assert.equal(m.photo.id, `/api/media/${m.id}`);
  id = m.id;
  const f = await PublicFile.GET(req(`/api/media/${id}`), P(id));
  assert.equal(f.status, 200);
  assert.equal(f.headers.get("content-type"), "image/webp");
  assert.equal((await sharp(Buffer.from(await f.arrayBuffer())).metadata()).format, "webp");
});

test("file .exe đổi đuôi .jpg bị chặn", async () => {
  const exe = Buffer.concat([Buffer.from("MZ\x90\x00"), Buffer.alloc(2000)]);
  assert.equal((await upload(form(exe, "anh.jpg", "image/jpeg"))).status, 400);
});

test("thiếu mô tả ảnh (alt) → 400; quá 15 MB → 413", async () => {
  assert.equal((await upload(form(await png(), "a.png", "image/png", { author: "X" }))).status, 400);
  const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(16 * 1024 * 1024)]);
  assert.equal((await upload(form(big, "to.jpg", "image/jpeg"))).status, 413);
});

test("id lạ / có ../ không đọc được file ngoài", async () => {
  assert.equal((await PublicFile.GET(req("/api/media/..%2F..%2Fetc%2Fpasswd"), P("../../etc/passwd"))).status, 404);
});

test("danh sách gồm ảnh tải lên và ảnh có sẵn của web", async () => {
  const r = (await (await Media.GET(req("/api/admin/media", { cookie }))).json()) as { uploads: unknown[]; catalog: unknown[] };
  assert.equal(r.uploads.length, 1);
  assert.ok(r.catalog.length > 50);
});

test("ảnh đang được bài dùng thì không xoá được; web nhận địa chỉ đầy đủ", async () => {
  const photo = { id: `/api/media/${id}`, alt: "Bãi bồi", author: "VQG" };
  saveItem("bao-ton", { data: { title: "Thử ảnh", text: "" } }, null);
  saveItem("tien-ich", { data: { title: "Có ảnh mới", text: "x", icon: "wc", photo } }, null);
  const a = buildSite("vi").amenities.find((x) => x.title === "Có ảnh mới") as { photo: { id: string } };
  assert.equal(a.photo.id, `http://localhost:3001/api/media/${id}`);
  assert.equal((await MediaOne.DELETE(req("/x", { method: "DELETE", cookie }), P(id))).status, 409);
});

test("ảnh không ai dùng thì xoá được, file biến mất", async () => {
  const r = await upload(form(await png(), "b.png", "image/png"));
  const m = (await r.json()) as { id: string };
  assert.equal((await MediaOne.DELETE(req("/x", { method: "DELETE", cookie }), P(m.id))).status, 200);
  assert.equal((await PublicFile.GET(req("/x"), P(m.id))).status, 404);
});

const mp4 = () => {
  const b = Buffer.alloc(4096);
  b.writeUInt32BE(32, 0);
  b.write("ftypisom", 4, "ascii");
  for (let i = 32; i < b.length; i++) b[i] = i % 251;
  return b;
};

test("tải video MP4 lên: giữ nguyên file, trả về mã video", async () => {
  const r = await upload(form(mp4(), "co.mp4", "video/mp4", { alt: "Cò mỏ thìa kiếm ăn", author: "VQG" }));
  assert.equal(r.status, 201);
  const m = (await r.json()) as { id: string; mime: string; bytes: number };
  assert.equal(m.mime, "video/mp4");
  assert.equal(m.bytes, 4096);
  vid = m.id;
});
let vid = "";

test("video trả theo đoạn (Range) để tua được", async () => {
  const r = await PublicFile.GET(req(`/api/media/${vid}`, { headers: { range: "bytes=100-199" } }), P(vid));
  assert.equal(r.status, 206);
  assert.equal(r.headers.get("content-range"), "bytes 100-199/4096");
  assert.equal(r.headers.get("accept-ranges"), "bytes");
  const buf = Buffer.from(await r.arrayBuffer());
  assert.equal(buf.length, 100);
  assert.equal(buf[0], 100 % 251);
  const bad = await PublicFile.GET(req(`/api/media/${vid}`, { headers: { range: "bytes=9999-" } }), P(vid));
  assert.equal(bad.status, 416);
  const full = await PublicFile.GET(req(`/api/media/${vid}`), P(vid));
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("content-type"), "video/mp4");
});

test("ảnh / video chèn GIỮA thân bài cũng tính là đang dùng, không xoá được", async () => {
  saveItem("tin-tuc", { data: { title: "Bài có video giữa", date: "09/12/2026", tag: "", excerpt: "", photo: { id: "18643030", alt: "a", author: "b" }, body: ["Mở đầu", `!video[clip](/api/media/${vid})`, "Kết"] } }, null);
  assert.equal((await MediaOne.DELETE(req("/x", { method: "DELETE", cookie }), P(vid))).status, 409);
  const site = buildSite("vi").news.find((n) => n.title === "Bài có video giữa") as { body: string[] };
  assert.equal(site.body[1], `!video[clip](http://localhost:3001/api/media/${vid})`);
});
