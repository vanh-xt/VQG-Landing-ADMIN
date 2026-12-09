/**
 * Tạo hoặc đặt lại tài khoản quản trị.
 *   npm run admin:create -- <email> <mật khẩu> [tên]
 */
import { createUser, setPassword } from "../src/lib/auth";
import { one, run } from "../src/db";

const [email, password, name = "Quản trị"] = process.argv.slice(2);
if (!email || !password) {
  console.error("Cách dùng: npm run admin:create -- <email> <mật khẩu> [tên]");
  process.exit(1);
}
const u = one<{ id: number }>("SELECT id FROM users WHERE email = ?", email.toLowerCase());
if (u) {
  setPassword(u.id, password);
  run("UPDATE users SET role = 'admin', active = 1 WHERE id = ?", u.id);
  console.log(`Đã đặt lại mật khẩu và quyền quản trị cho ${email}`);
} else {
  createUser(email, name, "admin", password);
  console.log(`Đã tạo tài khoản quản trị ${email}`);
}
