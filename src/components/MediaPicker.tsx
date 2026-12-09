"use client";
import Portal from "./Portal";
import { useEffect, useState } from "react";
import { photoUrl, type Photo } from "../shared/groups";
import { api } from "./api";
import UploadForm from "./UploadForm";

type Upload = { id: string; alt: string; author: string; mime: string; width: number | null; photo: Photo };
type Lib = { uploads: Upload[]; catalog: { name: string; photo: Photo }[] };

/** kind="video": chỉ hiện video đã tải lên (không có ảnh sẵn của web) */
export default function MediaPicker({ onPick, onClose, kind = "image" }: { onPick: (p: Photo) => void; onClose: () => void; kind?: "image" | "video" }) {
  const [lib, setLib] = useState<Lib | null>(null);
  const [tab, setTab] = useState<"up" | "web" | "new">("up");
  const [q, setQ] = useState("");
  const load = () =>
    api<Lib>("/api/admin/media").then((l) => {
      const uploads = l.uploads.filter((u) => u.mime.startsWith(kind));
      setLib({ uploads, catalog: kind === "video" ? [] : l.catalog });
      if (!uploads.length) setTab((t) => (t === "up" ? (kind === "video" ? "new" : "web") : t));
    });
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  const match = (p: Photo) => !q || `${p.alt} ${p.author}`.toLowerCase().includes(q.toLowerCase());
  const items = !lib ? [] : tab === "up" ? lib.uploads.map((u) => u.photo) : lib.catalog.map((c) => c.photo);

  return (
    <Portal>
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-6" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={kind === "video" ? "Chọn video" : "Chọn ảnh"}>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <h2 className="mr-3 font-semibold">{kind === "video" ? "Chọn video" : "Chọn ảnh"}</h2>
          {(kind === "video"
            ? ([["up", `Video đã tải lên (${lib?.uploads.length ?? 0})`], ["new", "+ Tải video mới"]] as const)
            : ([["up", `Ảnh đã tải lên (${lib?.uploads.length ?? 0})`], ["web", `Ảnh có sẵn của web (${lib?.catalog.length ?? 0})`], ["new", "+ Tải ảnh mới"]] as const)
          ).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-full px-3 py-1 text-sm ${tab === k ? "bg-ink text-white" : "text-ink/60 hover:bg-paper"}`}>{l}</button>
          ))}
          {tab !== "new" && <input className="input ml-auto h-8 max-w-56" placeholder="Tìm theo mô tả, tác giả…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />}
          <button className="btn btn-sm" onClick={onClose}>Đóng</button>
        </div>
        <div className="overflow-y-auto p-4">
          {tab === "new" ? (
            <UploadForm kind={kind} onDone={(p) => onPick(p)} />
          ) : !lib ? (
            <p className="text-ink/50">Đang tải…</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {items.filter(match).map((p) => (
                <button key={p.id} onClick={() => onPick(p)} className="group overflow-hidden rounded-lg border border-line text-left hover:ring-2 hover:ring-moss">
                  {kind === "video" ? (
                    <video src={p.id + "#t=1"} preload="metadata" muted className="aspect-[4/3] w-full bg-black object-cover" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl(p, 320)} alt={p.alt} loading="lazy" className="aspect-[4/3] w-full bg-paper object-cover" />
                  )}
                  <p className="truncate px-2 py-1 text-[11px] text-ink/60" title={p.alt}>{p.alt}</p>
                </button>
              ))}
              {!items.filter(match).length && <p className="col-span-full py-10 text-center text-ink/45">Không có ảnh nào.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
    </Portal>
  );
}
