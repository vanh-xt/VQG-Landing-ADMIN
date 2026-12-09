"use client";
/**
 * Vẽ ô nhập theo khung Field (shared/groups.ts). Ô có tiếng Anh thì hiện hai cột VI | EN cạnh nhau.
 * Giá trị đọc/ghi qua đường dẫn (vd "site.name") trên hai object data (VI) và en.
 */
import { useState } from "react";
import { getPath, photoUrl, type Field, type Photo, type SubField } from "../../shared/groups";
import MediaPicker from "../MediaPicker";
import RichEditor from "../RichEditor";

export type FieldCtx = {
  data: Record<string, unknown>;
  en: Record<string, unknown>;
  set: (path: string, v: unknown, lang?: "vi" | "en") => void;
  /** Giá trị mặc định (ô của trang): hiện khi bài chưa có giá trị */
  defOf?: (f: Field) => unknown;
  /** Ảnh mặc định theo tên trong photos.ts của web */
  photoByName: (name: string) => Photo | undefined;
  /** Ảnh làm nền cho ô ghim bản đồ */
  mapPhoto?: Photo;
};

const Counter = ({ v, max }: { v: string; max: number }) => (
  <span className={`text-[11px] ${v.length > max ? "font-medium text-red-600" : "text-ink/35"}`}>{v.length}/{max}</span>
);

function Label({ f, extra }: { f: Field; extra?: React.ReactNode }) {
  return (
    <div className="mb-1 flex items-end justify-between gap-2">
      <span className="text-xs font-medium text-ink/70">
        {f.label}
        {f.required && <span className="text-red-600"> *</span>}
      </span>
      {extra}
    </div>
  );
}

const Hint = ({ f }: { f: Field }) => (f.hint ? <p className="mt-1 text-[11px] leading-snug text-ink/45">{f.hint}</p> : null);

function TextPair({ f, ctx, multiline }: { f: Field & { max: number; en?: boolean }; ctx: FieldCtx; multiline?: boolean }) {
  const vi = (getPath(ctx.data, f.key) as string | undefined) ?? "";
  const en = (getPath(ctx.en, f.key) as string | undefined) ?? "";
  const Tag = multiline ? "textarea" : "input";
  return (
    <div>
      <Label f={f} />
      <div className={`grid gap-2 ${f.en ? "md:grid-cols-2" : ""}`}>
        <div>
          <Tag className="input" value={vi} onChange={(e) => ctx.set(f.key, e.target.value)} rows={multiline ? 3 : undefined} aria-label={`${f.label} (tiếng Việt)`} />
          <div className="mt-0.5 flex justify-between"><span className="text-[11px] text-ink/35">{f.en ? "Tiếng Việt" : ""}</span><Counter v={vi} max={f.max} /></div>
        </div>
        {f.en && (
          <div>
            <Tag className="input bg-sky-50/40" value={en} placeholder={vi ? `(trống = dùng tiếng Việt)` : ""} onChange={(e) => ctx.set(f.key, e.target.value, "en")} rows={multiline ? 3 : undefined} aria-label={`${f.label} (tiếng Anh)`} />
            <div className="mt-0.5 flex justify-between"><span className="text-[11px] text-sky-700/60">English</span><Counter v={en} max={f.max} /></div>
          </div>
        )}
      </div>
      <Hint f={f} />
    </div>
  );
}

export function PhotoBox({ value, fallback, onChange, label, allowClear = true }: { value: Photo | null | undefined; fallback?: Photo; onChange: (p: Photo | null) => void; label: string; allowClear?: boolean }) {
  const [open, setOpen] = useState(false);
  const shown = value ?? fallback;
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className="group relative block aspect-[16/10] w-full overflow-hidden rounded-lg border border-line bg-paper" aria-label={`Chọn ${label}`}>
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl(shown, 640)} alt={shown.alt} className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full place-items-center text-xs text-ink/40">Chưa có ảnh · bấm để chọn</span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pt-6 pb-1.5 text-left text-[11px] text-white opacity-0 transition group-hover:opacity-100">Đổi ảnh</span>
        {!value && fallback && <span className="chip absolute top-2 left-2 bg-white/90 text-ink/60">Ảnh mặc định</span>}
      </button>
      {shown && <p className="mt-1 truncate text-[11px] text-ink/45" title={shown.alt}>{shown.alt || "(chưa có mô tả ảnh)"} · {shown.author}</p>}
      {value && allowClear && (
        <button type="button" className="mt-1 text-[11px] text-red-700 hover:underline" onClick={() => onChange(null)}>{fallback ? "Về ảnh mặc định" : "Bỏ ảnh"}</button>
      )}
      {open && <MediaPicker onClose={() => setOpen(false)} onPick={(p) => { onChange(p); setOpen(false); }} />}
    </div>
  );
}

function ListField({ f, ctx }: { f: Extract<Field, { kind: "list" }>; ctx: FieldCtx }) {
  const rows = ((getPath(ctx.data, f.key) as Record<string, string>[] | undefined) ?? []);
  const enRows = ((getPath(ctx.en, f.key) as Record<string, string>[] | undefined) ?? []);
  const hasEn = f.item.some((s) => s.en);
  // Bản Anh ghép theo vị trí: thêm / xoá / đổi chỗ phải làm đồng thời ở cả hai
  const update = (vi: Record<string, string>[], en: Record<string, string>[]) => {
    ctx.set(f.key, vi);
    if (hasEn) ctx.set(f.key, en, "en");
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const a = [...rows], b = rows.map((_, k) => enRows[k] ?? {});
    [a[i], a[j]] = [a[j], a[i]];
    [b[i], b[j]] = [b[j], b[i]];
    update(a, b);
  };
  const cell = (s: SubField, i: number, lang: "vi" | "en") => {
    const src = lang === "vi" ? rows : enRows;
    const v = src[i]?.[s.key] ?? "";
    return (
      <input
        key={s.key + lang}
        className={`input h-8 ${s.width ?? "min-w-0 flex-1"} ${lang === "en" ? "bg-sky-50/40" : ""}`}
        value={v}
        placeholder={lang === "en" ? (rows[i]?.[s.key] || s.label) + " (EN)" : s.placeholder ?? s.label}
        maxLength={s.max * 2}
        aria-label={`${s.label} dòng ${i + 1}${lang === "en" ? " (tiếng Anh)" : ""}`}
        onChange={(e) => {
          if (lang === "vi") update(rows.map((r, k) => (k === i ? { ...r, [s.key]: e.target.value } : r)), enRows);
          else update(rows, rows.map((_, k) => (k === i ? { ...(enRows[k] ?? {}), [s.key]: e.target.value } : enRows[k] ?? {})));
        }}
      />
    );
  };
  return (
    <div>
      <Label f={f} extra={<span className="text-[11px] text-ink/35">{rows.length}/{f.max} dòng</span>} />
      <div className="space-y-2">
        {rows.map((_, i) => (
          <div key={i} className="flex gap-2 rounded-lg border border-line bg-paper/60 p-2">
            <div className="flex flex-col">
              <button type="button" className="px-1 text-ink/40 hover:text-ink disabled:opacity-20" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Lên">▲</button>
              <button type="button" className="px-1 text-ink/40 hover:text-ink disabled:opacity-20" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Xuống">▼</button>
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex gap-2">{f.item.map((s) => cell(s, i, "vi"))}</div>
              {hasEn && <div className="flex gap-2">{f.item.map((s) => (s.en ? cell(s, i, "en") : <span key={s.key} className={`${s.width ?? "flex-1"} shrink-0`} />))}</div>}
            </div>
            <button type="button" className="self-start px-1.5 text-lg leading-none text-ink/35 hover:text-red-600" aria-label={`Xoá dòng ${i + 1}`} onClick={() => update(rows.filter((_, k) => k !== i), enRows.filter((_, k) => k !== i))}>×</button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-sm mt-2"
        disabled={rows.length >= f.max}
        onClick={() => update([...rows, Object.fromEntries(f.item.map((s) => [s.key, ""]))], [...rows.map((_, k) => enRows[k] ?? {}), {}])}
      >
        + Thêm dòng
      </button>
      <Hint f={f} />
    </div>
  );
}

function PinField({ f, ctx }: { f: Field; ctx: FieldCtx }) {
  const pin = getPath(ctx.data, f.key) as { x: number; y: number } | null | undefined;
  return (
    <div>
      <Label f={f} extra={pin ? <button type="button" className="text-[11px] text-red-700 hover:underline" onClick={() => ctx.set(f.key, null)}>Bỏ ghim</button> : null} />
      <div
        className="relative aspect-[16/10] cursor-crosshair overflow-hidden rounded-lg border border-line bg-paper"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const round = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
          ctx.set(f.key, { x: round(((e.clientX - r.left) / r.width) * 100), y: round(((e.clientY - r.top) / r.height) * 100) });
        }}
      >
        {ctx.mapPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl(ctx.mapPhoto, 1024)} alt="Ảnh bản đồ" className="h-full w-full object-cover" draggable={false} />
        )}
        {pin && pin.x >= 0 && (
          <span className="absolute -translate-x-1/2 -translate-y-full text-2xl drop-shadow" style={{ left: `${pin.x}%`, top: `${pin.y}%` }} aria-hidden>📍</span>
        )}
      </div>
      <p className="mt-1 text-[11px] text-ink/45">{pin && pin.x >= 0 ? `Ghim tại x ${pin.x}%, y ${pin.y}%` : "Chưa đặt ghim"}. {f.hint}</p>
    </div>
  );
}

function VideoField({ f, ctx }: { f: Field; ctx: FieldCtx }) {
  const v = getPath(ctx.data, f.key) as { url: string; mime: string; caption?: string } | null | undefined;
  const set = (patch: Partial<{ url: string; mime: string; caption: string }>) => {
    const next = { url: v?.url ?? "", mime: v?.mime ?? "video/mp4", caption: v?.caption ?? "", ...patch };
    ctx.set(f.key, next.url ? { ...next, ...(next.caption ? {} : { caption: undefined }) } : null);
  };
  return (
    <div>
      <Label f={f} />
      <input className="input" placeholder="Đường dẫn video .mp4 (https://… hoặc /videos/…)" value={v?.url ?? ""} onChange={(e) => set({ url: e.target.value.trim() })} />
      {v?.url && <input className="input mt-2" placeholder="Chú thích video" value={v.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} />}
      {v?.url && <video src={v.url.startsWith("/") && !v.url.startsWith("/api/") ? (process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000") + v.url : v.url} controls className="mt-2 aspect-video w-full rounded-lg bg-black" preload="metadata" />}
      <Hint f={f} />
    </div>
  );
}

const toIso = (d: string) => (/^\d{2}\/\d{2}\/\d{4}$/.test(d) ? d.split("/").reverse().join("-") : "");
const fromIso = (d: string) => (d ? d.split("-").reverse().join("/") : "");

export function FieldView({ f, ctx }: { f: Field; ctx: FieldCtx }) {
  switch (f.kind) {
    case "text":
      return <TextPair f={f} ctx={ctx} />;
    case "textarea":
      return <TextPair f={f} ctx={ctx} multiline />;
    case "rich": {
      const vi = getPath(ctx.data, f.key) as string | string[] | undefined;
      const en = getPath(ctx.en, f.key) as string | string[] | undefined;
      return (
        <div>
          <Label f={f} />
          <div className={`grid gap-3 ${f.en ? "2xl:grid-cols-2" : ""}`}>
            <RichEditor mode={f.mode} value={vi} onChange={(v) => ctx.set(f.key, v)} label="Tiếng Việt" max={f.max} />
            {f.en && <RichEditor mode={f.mode} value={en} onChange={(v) => ctx.set(f.key, v, "en")} label="English (trống = dùng tiếng Việt)" max={f.max} tone="en" />}
          </div>
          {f.en && Array.isArray(vi) && Array.isArray(en) && en.length > 0 && en.length !== vi.length && (
            <p className="mt-1 text-[11px] text-amber-700">⚠ Bản Việt có {vi.length} đoạn/khối, bản Anh có {en.length}. Web ghép bản dịch theo thứ tự từng đoạn, nên hai bên nên cùng số đoạn.</p>
          )}
          <Hint f={f} />
        </div>
      );
    }
    case "image": {
      const def = ctx.defOf?.(f);
      return (
        <div>
          <Label f={f} />
          <PhotoBox label={f.label} value={getPath(ctx.data, f.key) as Photo | null | undefined} fallback={typeof def === "string" ? ctx.photoByName(def) : undefined} onChange={(p) => ctx.set(f.key, p)} />
          <Hint f={f} />
        </div>
      );
    }
    case "images": {
      const def = (ctx.defOf?.(f) as string[] | undefined) ?? [];
      const cur = getPath(ctx.data, f.key) as Photo[] | undefined;
      const list = cur?.length ? cur : def.map((n) => ctx.photoByName(n)).filter(Boolean) as Photo[];
      return (
        <div>
          <Label f={f} extra={<span className="text-[11px] text-ink/35">{list.length}/{f.max} ảnh{!cur?.length && def.length ? " · đang dùng bộ mặc định" : ""}</span>} />
          <div className="grid grid-cols-3 gap-2">
            {list.map((p, i) => (
              <div key={i} className="relative">
                <PhotoBox label={`ảnh ${i + 1}`} value={p} allowClear={false} onChange={(np) => np && ctx.set(f.key, list.map((x, k) => (k === i ? np : x)))} />
                <button type="button" className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-sm text-red-700 shadow" aria-label={`Bỏ ảnh ${i + 1}`} onClick={() => ctx.set(f.key, list.filter((_, k) => k !== i))}>×</button>
              </div>
            ))}
            {list.length < f.max && <AddPhoto onPick={(p) => ctx.set(f.key, [...list, p])} />}
          </div>
          <Hint f={f} />
        </div>
      );
    }
    case "cards": {
      const def = (ctx.defOf?.(f) as { title: string; note: string; image: string }[] | undefined) ?? [];
      const cur = getPath(ctx.data, f.key) as { title: string; note: string; photo: Photo | null }[] | undefined;
      const list = cur?.length ? cur : def.map((c) => ({ title: c.title, note: c.note, photo: ctx.photoByName(c.image) ?? null }));
      const enList = (getPath(ctx.en, f.key) as { title?: string; note?: string }[] | undefined) ?? [];
      const put = (vi: typeof list, en: typeof enList) => { ctx.set(f.key, vi); ctx.set(f.key, en, "en"); };
      return (
        <div>
          <Label f={f} />
          <div className="space-y-2">
            {list.map((c, i) => (
              <div key={i} className="grid grid-cols-[120px_1fr_auto] gap-3 rounded-lg border border-line bg-paper/60 p-2">
                <PhotoBox label={`ảnh thẻ ${i + 1}`} value={c.photo} allowClear={false} onChange={(p) => put(list.map((x, k) => (k === i ? { ...x, photo: p } : x)), enList)} />
                <div className="grid gap-1.5 md:grid-cols-2">
                  <input className="input h-8" value={c.title} placeholder="Tiêu đề" onChange={(e) => put(list.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)), enList)} />
                  <input className="input h-8 bg-sky-50/40" value={enList[i]?.title ?? ""} placeholder="Title (EN)" onChange={(e) => put(list, list.map((_, k) => (k === i ? { ...(enList[k] ?? {}), title: e.target.value } : enList[k] ?? {})))} />
                  <input className="input h-8" value={c.note} placeholder="Ghi chú" onChange={(e) => put(list.map((x, k) => (k === i ? { ...x, note: e.target.value } : x)), enList)} />
                  <input className="input h-8 bg-sky-50/40" value={enList[i]?.note ?? ""} placeholder="Note (EN)" onChange={(e) => put(list, list.map((_, k) => (k === i ? { ...(enList[k] ?? {}), note: e.target.value } : enList[k] ?? {})))} />
                </div>
                <button type="button" className="self-start px-1.5 text-lg text-ink/35 hover:text-red-600" aria-label="Xoá thẻ" onClick={() => put(list.filter((_, k) => k !== i), enList.filter((_, k) => k !== i))}>×</button>
              </div>
            ))}
          </div>
          {list.length < f.max && <button type="button" className="btn btn-sm mt-2" onClick={() => put([...list, { title: "", note: "", photo: null }], enList)}>+ Thêm thẻ</button>}
        </div>
      );
    }
    case "video":
      return <VideoField f={f} ctx={ctx} />;
    case "select":
      return (
        <label className="block">
          <Label f={f} />
          <select className="input" value={(getPath(ctx.data, f.key) as string) ?? ""} onChange={(e) => ctx.set(f.key, e.target.value)}>
            {!f.required && <option value="">(không chọn)</option>}
            {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <Hint f={f} />
        </label>
      );
    case "date":
      return (
        <label className="block">
          <Label f={f} />
          <input type="date" className="input" value={toIso((getPath(ctx.data, f.key) as string) ?? "")} onChange={(e) => ctx.set(f.key, fromIso(e.target.value))} />
        </label>
      );
    case "time":
      return (
        <label className="block">
          <Label f={f} />
          <input type="time" className="input" value={(getPath(ctx.data, f.key) as string) ?? ""} onChange={(e) => ctx.set(f.key, e.target.value)} />
        </label>
      );
    case "pin":
      return <PinField f={f} ctx={ctx} />;
    case "list":
      return <ListField f={f} ctx={ctx} />;
  }
}

function AddPhoto({ onPick }: { onPick: (p: Photo) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="grid aspect-[16/10] place-items-center rounded-lg border border-dashed border-line text-xs text-ink/50 hover:border-moss-deep hover:text-ink">+ Thêm ảnh</button>
      {open && <MediaPicker onClose={() => setOpen(false)} onPick={(p) => { onPick(p); setOpen(false); }} />}
    </>
  );
}

/** Ô nằm cột phải (ảnh, video, ghim) */
export const isSideField = (f: Field) => f.kind === "image" || f.kind === "video" || f.kind === "pin";
