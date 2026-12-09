"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "../../../components/api";

type U = { id: number; email: string; name: string; role: "admin" | "staff"; active: number; locked_until: number };

export default function Accounts({ users, meId }: { users: U[]; meId: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function act(p: Promise<unknown>) {
    setMsg("");
    try {
      await p;
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    await act(api("/api/admin/users", "POST", Object.fromEntries(f)).then(() => form.reset()));
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="card overflow-hidden">
        <table className="table">
          <thead><tr><th>Tên</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.name}{u.id === meId && <span className="ml-1 text-ink/40">(bạn)</span>}</td>
                <td>{u.email}</td>
                <td>
                  <select className="input h-8 w-32" value={u.role} disabled={u.id === meId} onChange={(e) => act(api(`/api/admin/users/${u.id}`, "PATCH", { role: e.target.value }))}>
                    <option value="admin">Quản trị</option>
                    <option value="staff">Nhân viên</option>
                  </select>
                </td>
                <td>{u.active ? (u.locked_until > Date.now() ? <span className="chip bg-amber-100 text-amber-800">Tạm khoá</span> : <span className="chip bg-green-100 text-green-800">Hoạt động</span>) : <span className="chip bg-zinc-200 text-zinc-700">Đã khoá</span>}</td>
                <td className="text-right whitespace-nowrap">
                  <button className="btn btn-sm" onClick={() => { const p = prompt(`Mật khẩu mới cho ${u.email} (từ 8 ký tự)`); if (p) act(api(`/api/admin/users/${u.id}`, "PATCH", { password: p })); }}>Đặt mật khẩu</button>{" "}
                  {u.id !== meId && <button className="btn btn-sm" onClick={() => act(api(`/api/admin/users/${u.id}`, "PATCH", { active: !u.active }))}>{u.active ? "Khoá" : "Mở khoá"}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={add} className="card h-fit space-y-3 p-5">
        <h2 className="font-semibold">Thêm tài khoản</h2>
        <label className="block"><span className="label">Tên</span><input name="name" required className="input" /></label>
        <label className="block"><span className="label">Email</span><input name="email" type="email" required className="input" /></label>
        <label className="block"><span className="label">Vai trò</span>
          <select name="role" className="input"><option value="staff">Nhân viên: sửa nội dung, xử lý đơn</option><option value="admin">Quản trị: thêm cả quản lý tài khoản</option></select>
        </label>
        <label className="block"><span className="label">Mật khẩu (từ 8 ký tự)</span><input name="password" type="text" required minLength={8} className="input" /></label>
        {msg && <p className="text-sm text-red-700">{msg}</p>}
        <button className="btn btn-primary w-full">Thêm</button>
      </form>
    </div>
  );
}
