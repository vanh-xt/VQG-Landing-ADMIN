import { z } from "zod";
import { all } from "../../../../db";
import { createUser, requireUser } from "../../../../lib/auth";
import { handle, json, readJson } from "../../../../lib/http";

export const GET = handle(async (req: Request) => {
  requireUser(req, "admin");
  const users = all("SELECT id, email, name, role, active, locked_until, created_at FROM users ORDER BY id");
  return json({ users });
});

const New = z.object({ email: z.string().max(200), name: z.string().max(100), role: z.enum(["admin", "staff"]), password: z.string() });

export const POST = handle(async (req: Request) => {
  requireUser(req, "admin");
  const b = New.parse(await readJson(req, 10_000));
  const id = createUser(b.email, b.name, b.role, b.password);
  return json({ id }, 201);
});
