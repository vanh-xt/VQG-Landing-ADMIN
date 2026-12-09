"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

type Rev = { id: number; version: number; action: string; visible: number; at: number; by_name: string | null };
const ACTION: Record<string, string> = { create: "Tạo", update: "Sửa", show: "Hiện", hide: "Ẩn", delete: "Xoá", restore: "Khôi phục" };

export const fmtTime = (t: number) => new Date(t).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function History({ grp, slug, onClose, onRestored }: { grp: string; slug: string; onClose: () => void; onRestored: () => void }) {
  const [revs, setRevs] = useState<Rev[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api<{ revisions: Rev[] }>(`/api/admin/content/${grp}/${slug}/history`).then((r) => setRevs(r.revisions), (e) => setErr(e.message));
  }, [grp, slug]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Lịch sử chỉnh sửa">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Lịch sử chỉnh sửa</h2>
          <button className="btn btn-sm" onClick={onClose}>Đóng</button>
        </div>
        {err && <p className="text-red-700">{err}</p>}
        {!revs && !err && <p className="text-ink/50">Đang tải…</p>}
        <ol className="space-y-2">
          {revs?.map((r, i) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
              <div>
                <p className="font-medium">{ACTION[r.action] ?? r.action} <span className="text-xs font-normal text-ink/45">· bản {r.version}</span></p>
                <p className="text-xs text-ink/50">{fmtTime(r.at)} · {r.by_name ?? "Hệ thống (nạp từ web)"}</p>
              </div>
              {i > 0 && r.action !== "delete" && (
                <button
                  className="btn btn-sm"
                  onClick={async () => {
                    if (!confirm("Đưa bài về đúng bản này? Bản hiện tại vẫn còn trong lịch sử.")) return;
                    try {
                      await api(`/api/admin/restore/${r.id}`, "POST");
                      onRestored();
                    } catch (e) {
                      setErr((e as Error).message);
                    }
                  }}
                >
                  Khôi phục
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
