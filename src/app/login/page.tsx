"use client";
import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: f.get("email"), password: f.get("password") }) });
    if (r.ok) {
      const next = new URLSearchParams(location.search).get("next");
      location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
    } else {
      setErr(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "Không đăng nhập được");
      setBusy(false);
    }
  }
  return (
    <main className="grid min-h-dvh place-items-center bg-ink p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <p className="text-xs font-medium tracking-wide text-moss-deep uppercase">Vườn Quốc gia Xuân Thủy</p>
        <h1 className="mt-1 text-2xl font-semibold">Đăng nhập quản trị</h1>
        <label className="mt-6 block">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="username" className="input" autoFocus />
        </label>
        <label className="mt-3 block">
          <span className="label">Mật khẩu</span>
          <input name="password" type="password" required autoComplete="current-password" className="input" />
        </label>
        {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
        <button disabled={busy} className="btn btn-primary mt-6 w-full">{busy ? "Đang vào…" : "Đăng nhập"}</button>
      </form>
    </main>
  );
}
