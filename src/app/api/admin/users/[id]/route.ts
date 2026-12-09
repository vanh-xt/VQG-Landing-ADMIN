import { z } from "zod";
import { one, run } from "../../../../../db";
import { requireUser, setPassword } from "../../../../../lib/auth";
import { HttpError, handle, json, readJson } from "../../../../../lib/http";

const Patch = z.object({
  name: z.string().min(1).max(100).optional(),
  role: z.enum(["admin", "staff"]).optional(),
  active: z.boolean().optional(),
  password: z.string().optional(),
});

export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = requireUser(req, "admin");
  const id = Number((await ctx.params).id);
  const b = Patch.parse(await readJson(req, 10_000));
  const u = one<{ id: number; role: string }>("SELECT id, role FROM users WHERE id = ?", id);
  if (!u) throw new HttpError(404, "Không có tài khoản này");
  if (id === me.id && (b.active === false || b.role === "staff")) throw new HttpError(400, "Không tự khoá hoặc tự hạ quyền chính mình");
  if (b.name !== undefined) run("UPDATE users SET name = ? WHERE id = ?", b.name, id);
  if (b.role !== undefined) run("UPDATE users SET role = ? WHERE id = ?", b.role, id);
  if (b.active !== undefined) {
    run("UPDATE users SET active = ?, failed = 0, locked_until = 0 WHERE id = ?", b.active ? 1 : 0, id);
    if (!b.active) run("DELETE FROM sessions WHERE user_id = ?", id);
  }
  if (b.password) setPassword(id, b.password);
  return json({ ok: true });
});
