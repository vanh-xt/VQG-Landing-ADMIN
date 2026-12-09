"use client";
import Portal from "./Portal";
/** Chèn video vào giữa bài: chọn / tải lên thư viện, hoặc dán link YouTube / .mp4 */
import { useState } from "react";
import { safeVideo, youtubeId } from "../lib/richtext";
import MediaPicker from "./MediaPicker";

export default function VideoDialog({ onInsert, onClose }: { onInsert: (v: { src: string; caption: string }) => void; onClose: () => void }) {
  const [lib, setLib] = useState(false);
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const src = url.trim();
  const ok = !!safeVideo(src);
  const yt = youtubeId(src);
  if (lib) return <MediaPicker kind="video" onClose={() => setLib(false)} onPick={(p) => onInsert({ src: p.id, caption: p.alt })} />;
  return (
    <Portal>
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-6" onClick={onClose}>
      <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Chèn video">
        <h2 className="text-lg font-semibold">Chèn video vào bài</h2>
        <button type="button" className="btn w-full justify-start" onClick={() => setLib(true)}>📁 Chọn trong thư viện / tải video MP4 từ máy lên</button>
        <div className="flex items-center gap-3 text-xs text-ink/40"><span className="h-px flex-1 bg-line" />hoặc dán link<span className="h-px flex-1 bg-line" /></div>
        <label className="block">
          <span className="label">Link YouTube hoặc link file .mp4</span>
          <input className="input" autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=… hoặc https://…/clip.mp4" />
          {src && !ok && <span className="mt-1 block text-xs text-red-700">Link chưa đúng. Nhận link YouTube (youtube.com/watch, youtu.be, shorts) hoặc file .mp4 / .webm qua https.</span>}
        </label>
        <label className="block"><span className="label">Chú thích (hiện dưới video)</span><input className="input" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} /></label>
        {ok && (yt ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}`} className="aspect-video w-full rounded-lg" title="Xem trước" /> : <video src={src} controls preload="metadata" className="aspect-video w-full rounded-lg bg-black" />)}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Huỷ</button>
          <button type="button" className="btn btn-primary" disabled={!ok} onClick={() => onInsert({ src, caption: caption.trim() })}>Chèn</button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
