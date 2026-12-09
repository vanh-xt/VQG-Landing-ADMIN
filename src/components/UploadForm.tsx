"use client";
import { useState, type FormEvent } from "react";
import type { Photo } from "../shared/groups";
import { api } from "./api";

export default function UploadForm({ onDone }: { onDone: (p: Photo) => void }) {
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
        {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span>Bấm để chọn ảnh (JPEG, PNG, WebP, tối đa 15 MB)</span>}
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : ""); }} />
      </label>
      <div className="space-y-3">
        <label className="block"><span className="label">Mô tả ảnh *</span><textarea name="alt" required maxLength={300} className="input" placeholder="Vd: Đàn cò mỏ thìa kiếm ăn trên bãi bồi lúc triều rút" /></label>
        <label className="block"><span className="label">Tác giả / nguồn</span><input name="author" maxLength={120} className="input" placeholder="Vd: VQG Xuân Thủy" /></label>
        <p className="text-xs text-ink/50">Ảnh được tự nén sang WebP, rộng tối đa 2400px để web tải nhanh.</p>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? "Đang tải lên…" : "Tải lên và dùng ảnh này"}</button>
      </div>
    </form>
  );
}
