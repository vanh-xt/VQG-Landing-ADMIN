/**
 * Đăng nhập: mật khẩu băm scrypt, phiên là chuỗi ngẫu nhiên lưu cookie httpOnly (CSDL chỉ giữ mã băm).
 * Sai 5 lần liền → khoá 15 phút.
 */
import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { one, run } from "../db";
import { HttpError, getCookie, sameOrigin } from "./http";

export type Role = "admin" | "staff";
export type User = { id: number; email: string; name: string; role: Role };

export const SESSION_COOKIE = "wa_session";
export const SESSION_DAYS = 14;
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60_000;

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = scryptSync(pw.normalize("NFC"), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export function verifyPassword(pw: string, stored: string) {
  const [alg, s, k] = stored.split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const want = Buffer.from(k, "base64url");
  const got = scryptSync(pw.normalize("NFC"), Buffer.from(s, "base64url"), want.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(want, got);
}

export function validatePassword(pw: string) {
  if (pw.length < 8) throw new HttpError(400, "Mật khẩu phải từ 8 ký tự");
  if (pw.length > 200) throw new HttpError(400, "Mật khẩu quá dài");
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function createUser(email: string, name: string, role: Role, password: string) {
  validatePassword(password);
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(e)) throw new HttpError(400, "Email không hợp lệ");
  if (one("SELECT id FROM users WHERE email = ?", e)) throw new HttpError(409, "Email đã có tài khoản");
  const r = run("INSERT INTO users (email, name, role, pass_hash, created_at) VALUES (?, ?, ?, ?, ?)", e, name.trim() || e, role, hashPassword(password), Date.now());
  return Number(r.lastInsertRowid);
}

export function setPassword(userId: number, password: string) {
  validatePassword(password);
  run("UPDATE users SET pass_hash = ?, failed = 0, locked_until = 0 WHERE id = ?", hashPassword(password), userId);
  run("DELETE FROM sessions WHERE user_id = ?", userId);
}

type Row = User & { pass_hash: string; active: number; failed: number; locked_until: number };

/** Trả token phiên (đưa vào cookie). Sai thì ném 401, đang khoá thì 429. */
export function login(email: string, password: string, now = Date.now()) {
  const u = one<Row>("SELECT * FROM users WHERE email = ?", String(email).trim().toLowerCase());
  if (!u || !u.active) {
    verifyPassword(password, "scrypt$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86)); // tốn thời gian như thật, không lộ email có tồn tại
    throw new HttpError(401, "Sai email hoặc mật khẩu");
  }
  if (u.locked_until > now) throw new HttpError(429, `Đăng nhập sai nhiều lần. Thử lại sau ${Math.ceil((u.locked_until - now) / 60_000)} phút`);
  if (!verifyPassword(String(password), u.pass_hash)) {
    const failed = u.failed + 1;
    run("UPDATE users SET failed = ?, locked_until = ? WHERE id = ?", failed >= MAX_FAILED ? 0 : failed, failed >= MAX_FAILED ? now + LOCK_MS : 0, u.id);
    throw new HttpError(401, "Sai email hoặc mật khẩu");
  }
  run("UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?", u.id);
  run("DELETE FROM sessions WHERE expires_at < ?", now);
  const token = randomBytes(32).toString("base64url");
  run("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", sha(token), u.id, now + SESSION_DAYS * 86_400_000);
  return token;
}

export function logout(token: string | undefined) {
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", sha(token));
}

export function userFromToken(token: string | undefined, now = Date.now()): User | null {
  if (!token) return null;
  const u = one<User & { expires_at: number; active: number }>(
    "SELECT u.id, u.email, u.name, u.role, u.active, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
    sha(token),
  );
  if (!u || u.expires_at < now || !u.active) return null;
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

/** Dùng trong route handler /api/admin/*: chưa đăng nhập → 401, thiếu quyền → 403 */
export function requireUser(req: Request, role?: Role): User {
  sameOrigin(req);
  const u = userFromToken(getCookie(req, SESSION_COOKIE));
  if (!u) throw new HttpError(401, "Chưa đăng nhập");
  if (role === "admin" && u.role !== "admin") throw new HttpError(403, "Chỉ quản trị mới làm được việc này");
  return u;
}

export function sessionCookie(token: string) {
  // Chạy nội bộ qua http thì không đặt Secure. Lên https thì đặt COOKIE_SECURE=1.
  const secure = process.env.COOKIE_SECURE === "1" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}
export const clearCookie = `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
