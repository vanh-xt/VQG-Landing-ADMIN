import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, req, cookieOf } from "./helpers";
import { createUser } from "../src/lib/auth";
import { normalizePhone, getTicket, listTickets, OVERDUE_MS } from "../src/lib/tickets";
import { run } from "../src/db";
import * as Login from "../src/app/api/auth/login/route";
import * as Contact from "../src/app/api/public/contact/route";
import * as Tickets from "../src/app/api/admin/tickets/route";
import * as TicketOne from "../src/app/api/admin/tickets/[id]/route";
import * as Notes from "../src/app/api/admin/tickets/[id]/notes/route";

let cookie = "";
let staffId = 0;
const P = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });
const WEB = { origin: "http://localhost:3000", "x-forwarded-for": "" };
let ipN = 0;
const send = (body: Record<string, unknown>, ip = `10.0.0.${++ipN}`) => Contact.POST(req("/api/public/contact", { method: "POST", headers: { ...WEB, "x-forwarded-for": ip }, body }));
const form = { name: "Nguyễn Thị Lan", phone: "0912 345 678", email: "lan@example.com", people: 4, date: "2026-12-20", topic: "Mùa chim di cư trú đông", kind: "tour", message: "Cho mình hỏi giá tour cho 4 người.", lang: "vi", page: "/lien-he/" };

before(async () => {
  freshDb();
  staffId = createUser("nv@test.vn", "Nhân viên A", "staff", "matkhau-nv1");
  cookie = cookieOf(await Login.POST(req("/api/auth/login", { method: "POST", body: { email: "nv@test.vn", password: "matkhau-nv1" } })));
});

test("chuẩn hoá số điện thoại", () => {
  assert.equal(normalizePhone("+84 912 345 678"), "0912345678");
  assert.equal(normalizePhone("0912.345.678"), "0912345678");
  assert.equal(normalizePhone("84912345678"), "0912345678");
  assert.equal(normalizePhone("02286.285.888"), "02286285888");
  assert.equal(normalizePhone("123"), null);
  assert.equal(normalizePhone("abc"), null);
});

let firstId = 0;
test("form hợp lệ → 201, đơn trạng thái Mới, có CORS cho web", async () => {
  const r = await send(form);
  assert.equal(r.status, 201);
  assert.equal(r.headers.get("access-control-allow-origin"), "http://localhost:3000");
  firstId = ((await r.json()) as { id: number }).id;
  const t = getTicket(firstId)!;
  assert.equal(t.status, "new");
  assert.equal(t.phone, "0912345678");
  assert.equal(t.visit_date, "2026-12-20");
  assert.equal(t.events[0].type, "created");
});

test("thiếu tên / SĐT sai → 400; lời nhắn quá dài → 400", async () => {
  assert.equal((await send({ ...form, name: "" })).status, 400);
  assert.equal((await send({ ...form, phone: "12" })).status, 400);
  assert.equal((await send({ ...form, message: "x".repeat(3001) })).status, 400);
});

test("bot điền ô bẫy → trả 200 giả, không lưu", async () => {
  const before = listTickets({}).total;
  const r = await send({ ...form, website: "http://spam.example" });
  assert.equal(r.status, 200);
  assert.equal(listTickets({}).total, before);
});

test("gửi trùng (cùng SĐT + nội dung) trong 2 phút → không tạo đơn mới", async () => {
  const before = listTickets({}).total;
  const r = await send(form);
  assert.equal(r.status, 200);
  assert.equal(((await r.json()) as { id: number }).id, firstId);
  assert.equal(listTickets({}).total, before);
});

test("một IP gửi quá 5 đơn / 10 phút → 429", async () => {
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await send({ ...form, message: `Câu hỏi số ${i}` }, "9.9.9.9")).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429]);
});

test("SĐT +84 và 0 gom về cùng một khách", async () => {
  const r = await send({ ...form, phone: "+84 912 345 678", message: "Hỏi thêm về lưu trú", kind: "luu-tru" });
  const t = getTicket(((await r.json()) as { id: number }).id)!;
  assert.equal(t.customer_id, getTicket(firstId)!.customer_id);
  assert.ok(t.history.length >= 2, "thấy các đơn trước của khách");
});

test("đổi trạng thái theo luồng; nhảy cóc Mới → Hoàn tất → 400", async () => {
  const patch = (body: unknown) => TicketOne.PATCH(req("/x", { method: "PATCH", cookie, body }), P(firstId));
  assert.equal((await patch({ status: "done" })).status, 400);
  assert.equal((await patch({ status: "received" })).status, 200);
  assert.equal((await patch({ status: "processing" })).status, 200);
  assert.equal((await patch({ status: "done", note: "Đã chốt tour ngày 20/12" })).status, 200);
  const t = getTicket(firstId)!;
  assert.equal(t.status, "done");
  assert.deepEqual(t.events.filter((e) => e.type === "status").map((e) => e.to_value), ["received", "processing", "done"]);
  assert.equal(t.events.at(-1)!.note, "Đã chốt tour ngày 20/12");
  assert.ok(t.events.some((e) => e.type === "assign" && e.to_value === "Nhân viên A"), "tự giao cho người tiếp nhận, có ghi vào dòng thời gian");
});

test("giao người phụ trách, ghi chú nội bộ; dòng thời gian không sửa được", async () => {
  assert.equal((await TicketOne.PATCH(req("/x", { method: "PATCH", cookie, body: { assignee: staffId } }), P(firstId))).status, 200);
  assert.equal((await Notes.POST(req("/x", { method: "POST", cookie, body: { note: "Khách muốn đi buổi sáng" } }), P(firstId))).status, 201);
  assert.equal((await Notes.POST(req("/x", { method: "POST", cookie, body: { note: "  " } }), P(firstId))).status, 400);
  const t = getTicket(firstId)!;
  assert.equal(t.assignee_id, staffId);
  assert.ok(t.events.some((e) => e.type === "note" && e.note === "Khách muốn đi buổi sáng"));
  assert.throws(() => run("UPDATE ticket_events SET note = 'sửa' WHERE ticket_id = ?", firstId), /không được sửa/);
});

test("lọc theo trạng thái, tìm theo SĐT; đơn Mới quá 24 giờ bị đánh dấu", async () => {
  run("UPDATE tickets SET created_at = ? WHERE id = (SELECT MAX(id) FROM tickets)", Date.now() - OVERDUE_MS - 1000);
  const r = (await (await Tickets.GET(req("/api/admin/tickets?status=new", { cookie }))).json()) as { items: { status: string; overdue: boolean }[] };
  assert.ok(r.items.length > 0 && r.items.every((x) => x.status === "new"));
  assert.ok(r.items.some((x) => x.overdue));
  assert.ok(listTickets({ q: "0912345678" }).total >= 2);
  assert.ok(listTickets({ q: "Lan" }).total >= 2);
  assert.equal((await Tickets.GET(req("/api/admin/tickets"))).status, 401);
});
