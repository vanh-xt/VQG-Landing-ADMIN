"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../../components/api";
import { NEXT, NEXT_ACTION, type Status } from "../../../../lib/tickets-shared";

export default function TicketActions({ id, status, assignee, staff, meId }: { id: number; status: Status; assignee: number | null; staff: { id: number; name: string }[]; meId: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function run(p: () => Promise<unknown>) {
    setBusy(true);
    setErr("");
    try {
      await p();
      setNote("");
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="mb-2 font-semibold">Xử lý</h2>
        <textarea className="input" rows={3} placeholder="Ghi chú (đã gọi khách, báo giá, hẹn lịch…). Khách không thấy." value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-2 flex flex-wrap gap-2">
          {NEXT[status].map((s) => (
            <button key={s} disabled={busy} className={`btn btn-sm ${s === "cancelled" ? "btn-danger" : "btn-primary"}`} onClick={() => run(() => api(`/api/admin/tickets/${id}`, "PATCH", { status: s, note }))}>
              {NEXT_ACTION[s]}
            </button>
          ))}
          <button disabled={busy || !note.trim()} className="btn btn-sm" onClick={() => run(() => api(`/api/admin/tickets/${id}/notes`, "POST", { note }))}>Chỉ lưu ghi chú</button>
        </div>
      </div>
      <label className="block">
        <span className="label">Người phụ trách</span>
        <div className="flex gap-2">
          <select className="input" value={assignee ?? ""} disabled={busy} onChange={(e) => run(() => api(`/api/admin/tickets/${id}`, "PATCH", { assignee: e.target.value ? Number(e.target.value) : null }))}>
            <option value="">— Chưa giao —</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {assignee !== meId && <button className="btn btn-sm h-9 whitespace-nowrap" disabled={busy} onClick={() => run(() => api(`/api/admin/tickets/${id}`, "PATCH", { assignee: meId }))}>Tôi nhận</button>}
        </div>
      </label>
      {err && <p className="text-sm text-red-700">{err}</p>}
    </section>
  );
}
