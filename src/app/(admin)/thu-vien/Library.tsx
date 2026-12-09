"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../components/api";
import UploadForm from "../../../components/UploadForm";
import { photoUrl, type Photo } from "../../../shared/groups";

type It = { id: string; alt: string; author: string; width: number | null; height: number | null; bytes: number; photo: Photo; used: number };

export default function Library({ items }: { items: It[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const shown = items.filter((i) => !q || `${i.alt} ${i.author}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <input className="input max-w-xs" placeholder="Tìm ảnh…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-sm text-ink/50">{items.length} ảnh tải lên</span>
        <button className="btn btn-primary ml-auto" onClick={() => setAdding((a) => !a)}>{adding ? "Đóng" : "+ Tải ảnh lên"}</button>
      </div>
      {adding && <div className="card p-5"><UploadForm onDone={() => { setAdding(false); router.refresh(); }} /></div>}
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {shown.map((i) => (
          <figure key={i.id} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(i.photo, 400)} alt={i.alt} loading="lazy" className="aspect-[4/3] w-full bg-paper object-cover" />
            <figcaption className="space-y-1 p-3 text-xs">
              <p className="line-clamp-2 font-medium" title={i.alt}>{i.alt}</p>
              <p className="text-ink/50">{i.author} · {i.width}×{i.height} · {Math.round(i.bytes / 1024)} KB</p>
              <p className={i.used ? "text-green-700" : "text-ink/40"}>{i.used ? `Đang dùng ở ${i.used} bài` : "Chưa dùng"}</p>
              <div className="flex gap-1 pt-1">
                <button className="btn btn-sm" onClick={async () => {
                  const alt = prompt("Mô tả ảnh", i.alt);
                  if (alt === null) return;
                  const author = prompt("Tác giả / nguồn", i.author) ?? i.author;
                  try { await api(`/api/admin/media/${i.id}`, "PATCH", { alt, author }); router.refresh(); } catch (e) { setErr((e as Error).message); }
                }}>Sửa mô tả</button>
                <button className="btn btn-danger btn-sm" disabled={i.used > 0} title={i.used ? "Đang được dùng, gỡ khỏi bài trước" : ""} onClick={async () => {
                  if (!confirm("Xoá hẳn ảnh này?")) return;
                  try { await api(`/api/admin/media/${i.id}`, "DELETE"); router.refresh(); } catch (e) { setErr((e as Error).message); }
                }}>Xoá</button>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      {!shown.length && <p className="py-10 text-center text-ink/45">Chưa có ảnh nào. Bấm «Tải ảnh lên».</p>}
      <p className="text-xs text-ink/45">Sửa mô tả ở đây không đổi mô tả trong các bài đã dùng ảnh (mỗi bài giữ bản riêng).</p>
    </div>
  );
}
