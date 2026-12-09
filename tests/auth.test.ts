import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, req, cookieOf } from "./helpers";
import { createUser, hashPassword, verifyPassword, login, userFromToken } from "../src/lib/auth";
import { run } from "../src/db";
import * as LoginRoute from "../src/app/api/auth/login/route";
import * as UsersRoute from "../src/app/api/admin/users/route";

before(() => {
  freshDb();
  createUser("admin@test.vn", "Quản trị", "admin", "matkhau-admin");
  createUser("nv@test.vn", "Nhân viên", "staff", "matkhau-nv1");
});

test("băm và kiểm mật khẩu, kể cả tiếng Việt có dấu", () => {
  const h = hashPassword("Mật khẩu đẹp 123");
  assert.ok(verifyPassword("Mật khẩu đẹp 123", h));
  assert.ok(!verifyPassword("Mat khau dep 123", h));
});

test("mật khẩu dưới 8 ký tự bị từ chối", () => {
  assert.throws(() => createUser("x@test.vn", "X", "staff", "1234567"), /8 ký tự/);
});

test("email trùng bị 409", () => {
  assert.throws(() => createUser("ADMIN@test.vn", "X", "staff", "12345678"), (e: { status?: number }) => e.status === 409);
});

test("phiên hết hạn thì không còn đăng nhập", () => {
  const t = login("admin@test.vn", "matkhau-admin");
  assert.equal(userFromToken(t)?.email, "admin@test.vn");
  assert.equal(userFromToken(t, Date.now() + 15 * 86_400_000), null);
});

test("API quản trị không có cookie → 401", async () => {
  const r = await UsersRoute.GET(req("/api/admin/users"));
  assert.equal(r.status, 401);
});

test("nhân viên gọi API tài khoản → 403, quản trị → 200", async () => {
  const nv = await LoginRoute.POST(req("/api/auth/login", { method: "POST", body: { email: "nv@test.vn", password: "matkhau-nv1" } }));
  assert.equal(nv.status, 200);
  assert.equal((await UsersRoute.GET(req("/api/admin/users", { cookie: cookieOf(nv) }))).status, 403);
  const ad = await LoginRoute.POST(req("/api/auth/login", { method: "POST", body: { email: "admin@test.vn", password: "matkhau-admin" } }));
  const list = await UsersRoute.GET(req("/api/admin/users", { cookie: cookieOf(ad) }));
  assert.equal(list.status, 200);
  const body = (await list.json()) as { users: { email: string; pass_hash?: string }[] };
  assert.equal(body.users.length, 2);
  assert.ok(!("pass_hash" in body.users[0]), "không được lộ mã băm mật khẩu");
});

test("gửi chéo trang (Origin lạ) → 403", async () => {
  const ad = await LoginRoute.POST(req("/api/auth/login", { method: "POST", body: { email: "admin@test.vn", password: "matkhau-admin" } }));
  const r = await UsersRoute.POST(req("/api/admin/users", { method: "POST", cookie: cookieOf(ad), headers: { origin: "https://evil.example", host: "localhost:3001" }, body: { email: "a@b.vn", name: "A", role: "staff", password: "12345678" } }));
  assert.equal(r.status, 403);
});

test("sai mật khẩu 5 lần thì khoá, kể cả nhập đúng sau đó", async () => {
  createUser("khoa@test.vn", "K", "staff", "dung-mat-khau");
  for (let i = 0; i < 5; i++) {
    const r = await LoginRoute.POST(req("/api/auth/login", { method: "POST", body: { email: "khoa@test.vn", password: "sai" } }));
    assert.equal(r.status, 401);
  }
  const r = await LoginRoute.POST(req("/api/auth/login", { method: "POST", body: { email: "khoa@test.vn", password: "dung-mat-khau" } }));
  assert.equal(r.status, 429);
  run("UPDATE users SET locked_until = 1 WHERE email = 'khoa@test.vn'");
  const ok = await LoginRoute.POST(req("/api/auth/login", { method: "POST", body: { email: "khoa@test.vn", password: "dung-mat-khau" } }));
  assert.equal(ok.status, 200);
});
