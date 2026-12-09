/** Người đang đăng nhập, dùng trong server component */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, userFromToken, type User } from "./auth";

export async function currentUser(): Promise<User | null> {
  return userFromToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function mustUser(role?: "admin"): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (role === "admin" && u.role !== "admin") redirect("/");
  return u;
}
