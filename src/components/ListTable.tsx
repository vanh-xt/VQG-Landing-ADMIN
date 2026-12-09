"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { photoUrl, type Photo } from "../shared/groups";
import { api } from "./api";
import { fmtTime } from "./History";

export type Row = { slug: string; title: string; photo?: Photo | null; visible: boolean; updated_at: number; sub?: string };

export default function ListTable({ grp, rows, base, one, webBase }: { grp: string; rows: Row[]; base: string; one: string; webBase?: string }) {
  const router = useRouter();
  const [list, setList] = useState(rows);
  const [drag, setDrag] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [prevRows, setPrevRows] = useState(rows);
  if (rows !== prevRows) { setPrevRows(rows); setList(rows); }

  const webUrl = process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000";
  const shown = q ? list.filter((r) => r.title.toLowerCase().includes(q.toLowerCase())) : list;

  async function saveOrder(next: Row[]) {
    setList(next);
    try {
      await api(`/api/admin/content/${grp}/order`, "POST", { slugs: next.map((r) => r.slug) });
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setList(rows);
    }
  }
  async function toggle(r: Row) {
    try {
      await api(`/api/admin/content/${grp}/${r.slug}`, "PATCH", { visible: !r.visible });
      setList((l) => l.map((x) => (x.slug === r.slug ? { ...x, visible: !x.visible } : x)));
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const n = [...list];
    [n[i], n[j]] = [n[j], n[i]];
    saveOrder(n);
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line p-3">
        <input className="input h-8 max-w-xs" placeholder="Tìm theo tên…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-xs text-ink/45">{list.length} mục · {list.filter((r) => r.visible).length} đang hiện{!q && list.length > 1 ? " · kéo ⠿ để đổi thứ tự" : ""}</span>
        <Link href={`${base}/moi`} className="btn btn-primary btn-sm ml-auto">+ Thêm {one}</Link>
      </div>
      {err && <p className="bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <table className="table">
        <thead>
          <tr><th className="w-8" /><th className="w-20">Ảnh</th><th>Tên</th><th className="w-28">Trên web</th><th className="w-36">Sửa lần cuối</th><th className="w-40" /></tr>
        </thead>
        <tbody>
          {shown.map((r) => {
            const i = list.indexOf(r);
            return (
              <tr
                key={r.slug}
                draggable={!q}
                onDragStart={() => setDrag(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (drag === null || drag === i) return;
                  const n = [...list];
                  const [m] = n.splice(drag, 1);
                  n.splice(i, 0, m);
                  setDrag(null);
                  saveOrder(n);
                }}
                className={`${drag === i ? "opacity-40" : ""} ${r.visible ? "" : "bg-paper/70 text-ink/50"}`}
              >
                <td className="cursor-grab text-ink/30 select-none" title="Kéo để đổi thứ tự">⠿</td>
                <td>
                  {r.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl(r.photo, 160)} alt="" className="h-10 w-16 rounded object-cover" loading="lazy" />
                  ) : <span className="block h-10 w-16 rounded bg-paper" />}
                </td>
                <td>
                  <Link href={`${base}/${r.slug}`} className="font-medium hover:underline">{r.title || "(chưa có tên)"}</Link>
                  {r.sub && <p className="text-xs text-ink/45">{r.sub}</p>}
                </td>
                <td>
                  <button onClick={() => toggle(r)} className={`chip ${r.visible ? "bg-green-100 text-green-800 hover:bg-green-200" : "bg-zinc-200 text-zinc-600 hover:bg-zinc-300"}`} title="Bấm để ẩn / hiện">
                    {r.visible ? "● Đang hiện" : "○ Đang ẩn"}
                  </button>
                </td>
                <td className="text-xs text-ink/55">{fmtTime(r.updated_at)}</td>
                <td className="text-right whitespace-nowrap">
                  {!q && <><button className="btn btn-sm px-1.5" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Lên">↑</button> <button className="btn btn-sm px-1.5" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Xuống">↓</button> </>}
                  {webBase && r.visible && <a className="btn btn-sm" href={`${webUrl}${webBase}${r.slug}/`} target="_blank" rel="noreferrer">Xem ↗</a>}{" "}
                  <Link className="btn btn-sm" href={`${base}/${r.slug}`}>Sửa</Link>
                </td>
              </tr>
            );
          })}
          {!shown.length && <tr><td colSpan={6} className="py-10 text-center text-ink/45">{q ? "Không tìm thấy." : "Chưa có mục nào."}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
