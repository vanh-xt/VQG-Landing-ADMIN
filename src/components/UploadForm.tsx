"use client";
import { useState, type FormEvent } from "react";
import type { Photo } from "../shared/groups";
import { api } from "./api";

export default function UploadForm({ onDone, kind = "image" }: { onDone: (p: Photo) => void; kind?: "image" | "video" }) {
  const isVideo = kind === "video";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ photo: Photo }>("/api/admin/media", "POST", new FormData(e.currentTarget));
      onDone(r.photo);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-[1fr_1fr]">
      <label className="grid aspect-[4/3] cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-paper text-sm text-ink/50 hover:border-moss-deep">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview ? (isVideo ? <video src={preview} className="h-full w-full bg-black object-contain" muted controls /> : <img src={preview} alt="" className="h-full w-full object-cover" />) : <span className="px-4 text-center">{isVideo ? "Bấm để chọn video (MP4 hoặc WebM, tối đa 300 MB)" : "Bấm để chọn ảnh (JPEG, PNG, WebP, tối đa 15 MB)"}</span>}
        <input type="file" name="file" accept={isVideo ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp"} required className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : ""); }} />
      </label>
      <div className="space-y-3">
        <label className="block"><span className="label">{isVideo ? "Mô tả / chú thích video *" : "Mô tả ảnh *"}</span><textarea name="alt" required maxLength={300} className="input" placeholder={isVideo ? "Vd: Đàn cò mỏ thìa kiếm ăn lúc triều rút" : "Vd: Đàn cò mỏ thìa kiếm ăn trên bãi bồi lúc triều rút"} /></label>
        <label className="block"><span className="label">Tác giả / nguồn</span><input name="author" maxLength={120} className="input" placeholder="Vd: VQG Xuân Thủy" /></label>
        <p className="text-xs text-ink/50">{isVideo ? "Video giữ nguyên file, không nén lại. Nên xuất MP4 (H.264), 720p hoặc 1080p, dưới 100 MB để khách xem trên điện thoại cho mượt. Video dài thì đưa lên YouTube rồi dán link sẽ nhẹ hơn." : "Ảnh được tự nén sang WebP, rộng tối đa 2400px để web tải nhanh."}</p>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? "Đang tải lên…" : isVideo ? "Tải lên và dùng video này" : "Tải lên và dùng ảnh này"}</button>
      </div>
    </form>
  );
}
