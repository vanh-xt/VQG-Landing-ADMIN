"use client";
/** Màn sửa một bài / một trang / cài đặt chung: chữ VI|EN bên trái, ảnh – video – ghim bên phải */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { setPath, slugify, type Field, type Photo } from "../shared/groups";
import { api } from "./api";
import { FieldView, isSideField, type FieldCtx } from "./fields/Fields";
import History from "./History";

type Obj = Record<string, unknown>;
export type FormItem = { slug: string; data: Obj; en: Obj; version?: number; visible: boolean; updated_at?: number };

type Props = {
  grp: string;
  fields: (Field & { section?: string; def?: unknown })[];
  sections?: { key: string; name: string; note?: string }[];
  item: FormItem;
  isNew?: boolean;
  /** Đường dẫn trang chi tiết trên web (có thì slug sửa được lúc tạo, rồi khoá) */
  detailPath?: string;
  /** Trang trên web để nút "Xem trên web" */
  webPath?: string;
  titleKey?: string;
  photos: Record<string, Photo>;
  mapPhoto?: Photo;
  /** Sau khi tạo mới thì chuyển tới editBase + slug */
  editBase?: string;
  backHref?: string;
  canDelete?: boolean;
};

type Issue = { path: (string | number)[]; message: string };

export default function ItemForm(p: Props) {
  const router = useRouter();
  const [data, setData] = useState<Obj>(p.item.data);
  const [en, setEn] = useState<Obj>(p.item.en);
  const [slug, setSlug] = useState(p.item.slug);
  const [slugTouched, setSlugTouched] = useState(false);
  const [version, setVersion] = useState(p.item.version);
  const [visible, setVisible] = useState(p.item.visible);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string; issues?: Issue[] } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const webUrl = process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000";

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", h);
    return () => removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = useCallback(
    (path: string, v: unknown, lang: "vi" | "en" = "vi") => {
      setDirty(true);
      if (lang === "en") setEn((o) => setPath(o, path, v));
      else {
        setData((o) => setPath(o, path, v));
        if (p.isNew && p.detailPath && !slugTouched && path === p.titleKey) setSlug(slugify(String(v)));
      }
    },
    [p.isNew, p.detailPath, p.titleKey, slugTouched],
  );

  const ctx: FieldCtx = useMemo(
    () => ({ data, en, set, defOf: (f) => (f as { def?: unknown }).def, photoByName: (n) => p.photos[n], mapPhoto: p.mapPhoto }),
    [data, en, set, p.photos, p.mapPhoto],
  );

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      if (p.isNew) {
        const it = await api<{ slug: string }>(`/api/admin/content/${p.grp}`, "POST", { slug: p.detailPath ? slug : undefined, data, en, visible });
        setDirty(false);
        router.replace(p.editBase ? p.editBase + it.slug : "/");
        router.refresh();
        return;
      }
      const it = await api<{ version: number }>(`/api/admin/content/${p.grp}/${slug}`, "PUT", { data, en, visible, version });
      setVersion(it.version);
      setDirty(false);
      setMsg({ kind: "ok", text: "Đã lưu. Web đã đổi theo." });
      router.refresh();
    } catch (e) {
      const d = (e as { data?: { issues?: Issue[] } }).data;
      setMsg({ kind: "err", text: (e as Error).message, issues: d?.issues });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Xoá bài này khỏi web? Vẫn khôi phục được trong lịch sử.")) return;
    await api(`/api/admin/content/${p.grp}/${slug}`, "DELETE");
    setDirty(false);
    router.replace(p.backHref ?? "/");
    router.refresh();
  }

  const label = (path: (string | number)[]) => {
    const key = path.filter((x) => typeof x === "string").join(".");
    return p.fields.find((f) => key === f.key || key.startsWith(f.key + "."))?.label ?? key;
  };

  const main = p.fields.filter((f) => !isSideField(f));
  const side = p.fields.filter(isSideField);
  const bySection = (list: typeof main) => {
    if (!p.sections) return [{ key: "", name: "", fields: list }];
    return p.sections.map((s) => ({ ...s, fields: list.filter((f) => f.section === s.key) })).filter((s) => s.fields.length);
  };
  const publicHref = p.webPath ? webUrl + p.webPath : p.detailPath && !p.isNew ? `${webUrl}${p.detailPath}${slug}/` : null;

  return (
    <div className="pb-24">
      <div className="grid gap-6 px-8 py-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {p.detailPath && (
            <div className="card p-5">
              <label className="block">
                <span className="label">Đường dẫn trên web</span>
                <div className="flex items-center gap-1 text-sm">
                  <span className="text-ink/45">{p.detailPath}</span>
                  {p.isNew ? (
                    <input className="input h-8 max-w-sm" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} />
                  ) : (
                    <code className="rounded bg-paper px-1.5 py-0.5">{slug}</code>
                  )}
                  <span className="text-ink/45">/</span>
                </div>
                <span className="mt-1 block text-[11px] text-ink/45">{p.isNew ? "Tự sinh từ tên. Lưu rồi thì không đổi được nữa (để link đã chia sẻ không chết)." : "Đã khoá để link cũ không chết."}</span>
              </label>
            </div>
          )}
          {bySection(main).map((s) => (
            <section key={s.key} className="card space-y-5 p-5">
              {s.name && (
                <div>
                  <h2 className="font-semibold">{s.name}</h2>
                  {"note" in s && s.note && <p className="text-xs text-ink/50">{s.note as string}</p>}
                </div>
              )}
              {s.fields.map((f) => <FieldView key={f.key} f={f} ctx={ctx} />)}
            </section>
          ))}
        </div>
        <aside className="space-y-5">
          {side.length > 0 && (
            <section className="card space-y-5 p-5 xl:sticky xl:top-28">
              {side.map((f) => <FieldView key={f.key} f={f} ctx={ctx} />)}
            </section>
          )}
        </aside>
      </div>

      <div className="fixed right-0 bottom-0 left-60 z-30 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-8 py-3 backdrop-blur">
        <button className="btn btn-primary min-w-28" disabled={busy || (!dirty && !p.isNew)} onClick={save}>{busy ? "Đang lưu…" : p.isNew ? "Tạo và đăng" : "Lưu"}</button>
        {p.canDelete !== false && !p.webPath && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={visible} onChange={(e) => { setVisible(e.target.checked); setDirty(true); }} /> Hiện trên web
          </label>
        )}
        {dirty && <span className="text-xs text-amber-700">● Có thay đổi chưa lưu</span>}
        {msg && (
          <div className={`text-sm ${msg.kind === "ok" ? "text-green-700" : "text-red-700"}`} role="status">
            {msg.text}
            {msg.issues && <ul className="text-xs">{msg.issues.slice(0, 5).map((i, k) => <li key={k}>• {label(i.path)}: {i.message}</li>)}</ul>}
          </div>
        )}
        <div className="ml-auto flex gap-2">
          {publicHref && <a className="btn" href={publicHref} target="_blank" rel="noreferrer">Xem trên web ↗</a>}
          {!p.isNew && <button className="btn" onClick={() => setShowHistory(true)}>Lịch sử</button>}
          {!p.isNew && p.canDelete !== false && !p.webPath && <button className="btn btn-danger" onClick={remove}>Xoá</button>}
        </div>
      </div>
      {showHistory && <History grp={p.grp} slug={slug} onClose={() => setShowHistory(false)} onRestored={() => { setDirty(false); location.reload(); }} />}
    </div>
  );
}
