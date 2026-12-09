/**
 * Đơn liên hệ: khách gửi form trên web → đơn "Mới" → tiếp nhận → đang xử lý → hoàn tất / huỷ.
 * Khách gom theo số điện thoại đã chuẩn hoá. Dòng thời gian chỉ thêm (CSDL có trigger chặn sửa / xoá).
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { all, db, one, run, tx } from "../db";
import { HttpError } from "./http";
import { dailySalt } from "./salt";

import { KINDS, NEXT, STATUSES, STATUS_LABEL, type Kind, type Status } from "./tickets-shared";
export { KINDS, NEXT, STATUSES, STATUS_LABEL, type Kind, type Status };

export const OVERDUE_MS = 24 * 3600_000;
const RATE_WINDOW = 10 * 60_000;
const RATE_MAX = 5;
const DUP_WINDOW = 2 * 60_000;

export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+84")) d = "0" + d.slice(3);
  else if (d.startsWith("84") && d.length >= 11) d = "0" + d.slice(2);
  d = d.replace(/\D/g, "");
  return /^0\d{8,10}$/.test(d) ? d : null;
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const hashIp = (ip: string, now = Date.now()) => sha(`${ip}|${dailySalt(now)}`).slice(0, 32);

export const ContactInput = z.object({
  name: z.string().trim().min(1, "Chưa nhập họ tên").max(100),
  phone: z.string().max(30),
  email: z.union([z.literal(""), z.string().trim().email("Email không hợp lệ").max(200)]).optional(),
  people: z.union([z.coerce.number().int().min(1).max(1000), z.literal("")]).optional(),
  date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional(),
  topic: z.string().trim().max(200).optional(),
  kind: z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]).optional(),
  message: z.string().trim().max(3000, "Lời nhắn quá dài (tối đa 3000 ký tự)").optional(),
  lang: z.enum(["vi", "en"]).optional(),
  page: z.string().max(200).optional(),
  /** ô bẫy: người thật không thấy, bot điền vào */
  website: z.string().max(500).optional(),
});

export type SubmitResult = { id: number | null; created: boolean; ignored?: boolean };

export function submitContact(raw: unknown, ip: string, now = Date.now()): SubmitResult {
  const b = ContactInput.parse(raw);
  if (b.website) return { id: null, created: false, ignored: true };
  const phone = normalizePhone(b.phone);
  if (!phone) throw new HttpError(400, "Số điện thoại không hợp lệ");
  const ipHash = hashIp(ip, now);
  const message = b.message ?? "";
  const fp = sha(`${phone}|${message.trim().toLowerCase()}|${b.topic ?? ""}`);
  return tx(db(), () => {
    const dup = one<{ id: number }>("SELECT id FROM tickets WHERE fingerprint = ? AND created_at > ? ORDER BY id DESC LIMIT 1", fp, now - DUP_WINDOW);
    if (dup) return { id: dup.id, created: false };
    const recent = one<{ n: number }>("SELECT COUNT(*) n FROM tickets WHERE ip_hash = ? AND created_at > ?", ipHash, now - RATE_WINDOW)!.n;
    if (recent >= RATE_MAX) throw new HttpError(429, "Bạn gửi nhiều quá, vui lòng thử lại sau ít phút hoặc gọi đường dây nóng");
    const email = b.email ?? "";
    run(
      `INSERT INTO customers (phone, name, email, first_at, last_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(phone) DO UPDATE SET name = excluded.name, email = CASE WHEN excluded.email <> '' THEN excluded.email ELSE customers.email END, last_at = excluded.last_at`,
      phone, b.name, email, now, now,
    );
    const cid = one<{ id: number }>("SELECT id FROM customers WHERE phone = ?", phone)!.id;
    const r = run(
      `INSERT INTO tickets (customer_id, kind, name, phone, email, people, visit_date, topic, message, lang, source_page, fingerprint, ip_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      cid, b.kind ?? "khac", b.name, phone, email, typeof b.people === "number" ? b.people : null, b.date || null, b.topic ?? "", message, b.lang ?? "vi", b.page ?? "", fp, ipHash, now, now,
    );
    const id = Number(r.lastInsertRowid);
    run("INSERT INTO ticket_events (ticket_id, type, to_value, at) VALUES (?, 'created', 'new', ?)", id, now);
    return { id, created: true };
  });
}

export type Ticket = {
  id: number; customer_id: number; kind: Kind; status: Status; name: string; phone: string; email: string; people: number | null; visit_date: string | null;
  topic: string; message: string; lang: string; source_page: string; assignee_id: number | null; assignee_name: string | null; created_at: number; updated_at: number;
};
export type TicketEvent = { id: number; type: string; from_value: string | null; to_value: string | null; note: string; user_name: string | null; at: number };

const SELECT = "SELECT t.*, u.name assignee_name FROM tickets t LEFT JOIN users u ON u.id = t.assignee_id";

export function getTicket(id: number) {
  const t = one<Ticket>(`${SELECT} WHERE t.id = ?`, id);
  if (!t) return null;
  const events = all<TicketEvent>("SELECT e.id, e.type, e.from_value, e.to_value, e.note, e.at, u.name user_name FROM ticket_events e LEFT JOIN users u ON u.id = e.user_id WHERE ticket_id = ? ORDER BY e.id", id);
  const history = all<Pick<Ticket, "id" | "status" | "kind" | "topic" | "created_at">>("SELECT id, status, kind, topic, created_at FROM tickets WHERE customer_id = ? ORDER BY created_at DESC", t.customer_id);
  return { ...t, events, history };
}

export function changeStatus(id: number, to: Status, userId: number, note = "", now = Date.now()) {
  tx(db(), () => {
    const t = one<{ status: Status; assignee_id: number | null }>("SELECT status, assignee_id FROM tickets WHERE id = ?", id);
    if (!t) throw new HttpError(404, "Không có đơn này");
    if (!NEXT[t.status].includes(to)) throw new HttpError(400, `Không chuyển được từ «${STATUS_LABEL[t.status]}» sang «${STATUS_LABEL[to]}»`);
    run("UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?", to, now, id);
    run("INSERT INTO ticket_events (ticket_id, type, from_value, to_value, note, user_id, at) VALUES (?, 'status', ?, ?, ?, ?, ?)", id, t.status, to, note.trim().slice(0, 2000), userId, now);
    // tiếp nhận đơn chưa ai phụ trách → người tiếp nhận phụ trách luôn
    if (to === "received" && !t.assignee_id) assign(id, userId, userId, now);
  });
}

export function assign(id: number, assignee: number | null, userId: number, now = Date.now()) {
  tx(db(), () => {
    const t = one<{ assignee_id: number | null }>("SELECT assignee_id FROM tickets WHERE id = ?", id);
    if (!t) throw new HttpError(404, "Không có đơn này");
    const u = assignee === null ? null : one<{ name: string }>("SELECT name FROM users WHERE id = ? AND active = 1", assignee);
    if (assignee !== null && !u) throw new HttpError(400, "Không có nhân viên này");
    const prev = t.assignee_id ? one<{ name: string }>("SELECT name FROM users WHERE id = ?", t.assignee_id)?.name ?? null : null;
    run("UPDATE tickets SET assignee_id = ?, updated_at = ? WHERE id = ?", assignee, now, id);
    run("INSERT INTO ticket_events (ticket_id, type, from_value, to_value, user_id, at) VALUES (?, 'assign', ?, ?, ?, ?)", id, prev, u?.name ?? null, userId, now);
  });
}

export function addNote(id: number, note: string, userId: number, now = Date.now()) {
  const n = note.trim();
  if (!n) throw new HttpError(400, "Ghi chú trống");
  if (n.length > 2000) throw new HttpError(400, "Ghi chú quá dài");
  if (!one("SELECT id FROM tickets WHERE id = ?", id)) throw new HttpError(404, "Không có đơn này");
  run("INSERT INTO ticket_events (ticket_id, type, note, user_id, at) VALUES (?, 'note', ?, ?, ?)", id, n, userId, now);
  run("UPDATE tickets SET updated_at = ? WHERE id = ?", now, id);
}

export type TicketFilter = { status?: string; kind?: string; q?: string; from?: string; to?: string; assignee?: string; page?: number };
export const PAGE_SIZE = 30;

export function listTickets(f: TicketFilter, now = Date.now()) {
  const where: string[] = [];
  const p: (string | number)[] = [];
  if (f.status === "open") where.push("t.status IN ('new','received','processing')");
  else if (f.status && (STATUSES as readonly string[]).includes(f.status)) (where.push("t.status = ?"), p.push(f.status));
  if (f.kind && f.kind in KINDS) (where.push("t.kind = ?"), p.push(f.kind));
  if (/^\d+$/.test(f.assignee ?? "")) (where.push("t.assignee_id = ?"), p.push(Number(f.assignee)));
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) (where.push("t.created_at >= ?"), p.push(Date.parse(f.from + "T00:00:00+07:00")));
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) (where.push("t.created_at < ?"), p.push(Date.parse(f.to + "T00:00:00+07:00") + 86_400_000));
  if (f.q?.trim()) {
    const q = f.q.trim();
    const phone = normalizePhone(q);
    where.push("(t.name LIKE ? OR t.phone LIKE ? OR t.email LIKE ? OR t.topic LIKE ? OR t.message LIKE ?)");
    const like = `%${q.replace(/[%_]/g, "")}%`;
    p.push(like, phone ? `%${phone}%` : like, like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = one<{ n: number }>(`SELECT COUNT(*) n FROM tickets t ${w}`, ...p)!.n;
  const page = Math.max(1, f.page ?? 1);
  const items = all<Ticket>(`${SELECT} ${w} ORDER BY CASE t.status WHEN 'new' THEN 0 WHEN 'received' THEN 1 WHEN 'processing' THEN 2 ELSE 3 END, t.created_at DESC LIMIT ? OFFSET ?`, ...p, PAGE_SIZE, (page - 1) * PAGE_SIZE)
    .map((t) => ({ ...t, overdue: t.status === "new" && now - t.created_at > OVERDUE_MS }));
  return { total, page, items };
}

export const newTicketCount = () => one<{ n: number }>("SELECT COUNT(*) n FROM tickets WHERE status = 'new'")?.n ?? 0;

export function statusCounts() {
  const rows = all<{ status: Status; n: number }>("SELECT status, COUNT(*) n FROM tickets GROUP BY status");
  return Object.fromEntries(STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0])) as Record<Status, number>;
}

export type Customer = { id: number; phone: string; name: string; email: string; first_at: number; last_at: number; total: number; open: number };
export function listCustomers(q = "") {
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const phone = normalizePhone(q);
  return all<Customer>(
    `SELECT c.*, COUNT(t.id) total, SUM(t.status IN ('new','received','processing')) open
     FROM customers c LEFT JOIN tickets t ON t.customer_id = c.id
     WHERE c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?
     GROUP BY c.id ORDER BY c.last_at DESC LIMIT 500`,
    like, phone ? `%${phone}%` : like, like,
  );
}

export function getCustomer(id: number) {
  const c = one<Omit<Customer, "total" | "open">>("SELECT * FROM customers WHERE id = ?", id);
  if (!c) return null;
  const tickets = all<Ticket>(`${SELECT} WHERE t.customer_id = ? ORDER BY t.created_at DESC`, id);
  return { ...c, tickets };
}
