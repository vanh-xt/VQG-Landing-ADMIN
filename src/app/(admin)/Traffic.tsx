"use client";
/** Biểu đồ khách theo ngày + các bảng xếp hạng. Một chuỗi số liệu → không cần chú giải, tiêu đề nói đang vẽ gì. */
import { useState } from "react";
import { api } from "../../components/api";

type Row = { key: string; views: number; visitors: number };
type S = { days: { day: string; views: number; visitors: number }[]; totals: { views: number; visitors: number }; top: Record<"path" | "ref" | "device" | "lang", Row[]>; live: number };

const SERIES = "#4f7a2c"; // đã qua validate_palette (độ sáng, độ đậm, tương phản trên nền trắng)
const n = (x: number) => x.toLocaleString("vi-VN");
const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const DEVICE: Record<string, string> = { mobile: "Điện thoại", tablet: "Máy tính bảng", desktop: "Máy tính" };
const LANG: Record<string, string> = { vi: "Tiếng Việt", en: "Tiếng Anh" };

/** Trần trục là số chẵn đẹp để vạch giữa cũng là số nguyên (đếm người không có 2,5) */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 6, 8, 10].map((m) => m * p).find((m) => m >= v)!;
}

function Columns({ days, metric }: { days: S["days"]; metric: "visitors" | "views" }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 1000, H = 240, L = 44, B = 26, T = 12;
  const max = niceMax(Math.max(...days.map((d) => d[metric]), 1));
  const slot = (W - L) / days.length;
  const bw = Math.min(24, Math.max(3, slot - 2));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, max / 2, max];
  const every = Math.ceil(days.length / 10);
  const h = hover !== null ? days[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-60 w-full" role="img" aria-label={`Biểu đồ cột: ${metric === "visitors" ? "số khách" : "lượt xem"} theo ngày`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="#e2e6df" strokeWidth={1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#161d1880">{n(t)}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = L + i * slot + (slot - bw) / 2;
          const v = d[metric];
          const top = y(v), base = y(0), r = Math.min(4, bw / 2, base - top);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)}>
              <rect x={L + i * slot} y={T} width={slot} height={H - T - B} fill="transparent" />
              {v > 0 && <path d={`M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${base} Z`} fill={SERIES} opacity={hover === null || hover === i ? 1 : 0.45} />}
              {(i % every === 0 || i === days.length - 1) && <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#161d1880">{dm(d.day)}</text>}
            </g>
          );
        })}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg" style={{ left: `${((L + hover! * slot + slot / 2) / W) * 100}%`, transform: "translateX(-50%)" }}>
          <p className="font-medium">{h.day.split("-").reverse().join("/")}</p>
          <p>{n(h.visitors)} khách · {n(h.views)} lượt xem</p>
        </div>
      )}
    </div>
  );
}

function Bars({ title, rows, label, empty }: { title: string; rows: Row[]; label?: (k: string) => string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.views));
  return (
    <section className="card p-5">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {!rows.length && <p className="text-xs text-ink/45">{empty}</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.key} title={`${n(r.views)} lượt xem · ${n(r.visitors)} khách`}>
            <div className="flex justify-between gap-3 text-xs"><span className="truncate">{label ? label(r.key) : r.key}</span><span className="tabular-nums text-ink/70">{n(r.views)}</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-paper"><div className="h-1.5 rounded-full" style={{ width: `${(r.views / max) * 100}%`, background: SERIES }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Traffic({ initial }: { initial: S }) {
  const [s, setS] = useState(initial);
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState<"visitors" | "views">("visitors");
  const [table, setTable] = useState(false);
  const [busy, setBusy] = useState(false);
  async function load(d: number) {
    setDays(d);
    setBusy(true);
    try { setS(await api<S>(`/api/admin/stats?days=${d}`)); } finally { setBusy(false); }
  }
  const pill = (on: boolean) => `rounded-full px-3 py-1 text-xs ${on ? "bg-ink text-white" : "text-ink/60 hover:bg-paper"}`;
  return (
    <div className="space-y-6">
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div>
            <h2 className="font-semibold">{metric === "visitors" ? "Khách truy cập" : "Lượt xem trang"} theo ngày</h2>
            <p className="text-xs text-ink/50">{days} ngày qua: <b className="text-ink">{n(s.totals.visitors)}</b> khách · <b className="text-ink">{n(s.totals.views)}</b> lượt xem{busy ? " · đang tải…" : ""}</p>
          </div>
          <div className="ml-auto flex flex-wrap gap-1">
            <button className={pill(metric === "visitors")} onClick={() => setMetric("visitors")}>Khách</button>
            <button className={pill(metric === "views")} onClick={() => setMetric("views")}>Lượt xem</button>
            <span className="mx-1 w-px bg-line" />
            {[7, 30, 90].map((d) => <button key={d} className={pill(days === d)} onClick={() => load(d)}>{d} ngày</button>)}
            <span className="mx-1 w-px bg-line" />
            <button className={pill(table)} onClick={() => setTable((t) => !t)}>Bảng số liệu</button>
          </div>
        </div>
        {table ? (
          <div className="max-h-72 overflow-y-auto">
            <table className="table">
              <thead><tr><th>Ngày</th><th className="text-right">Khách</th><th className="text-right">Lượt xem</th></tr></thead>
              <tbody>{[...s.days].reverse().map((d) => <tr key={d.day}><td>{d.day.split("-").reverse().join("/")}</td><td className="text-right tabular-nums">{n(d.visitors)}</td><td className="text-right tabular-nums">{n(d.views)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : (
          <Columns days={s.days} metric={metric} />
        )}
        <p className="mt-2 text-[11px] text-ink/40">Không dùng cookie, không lưu IP. Một người xem nhiều ngày được tính là một khách mỗi ngày. Bot và trình duyệt tự động không được tính.</p>
      </section>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <div className="lg:col-span-2"><Bars title="Trang xem nhiều nhất" rows={s.top.path} empty="Chưa có lượt xem." /></div>
        <Bars title="Khách đến từ đâu" rows={s.top.ref} label={(k) => k || "Gõ thẳng địa chỉ / không rõ"} empty="Chưa có dữ liệu." />
        <div className="space-y-4">
          <Bars title="Thiết bị" rows={s.top.device} label={(k) => DEVICE[k] ?? k} empty="Chưa có dữ liệu." />
          <Bars title="Ngôn ngữ đang xem" rows={s.top.lang} label={(k) => LANG[k] ?? k} empty="Chưa có dữ liệu." />
        </div>
      </div>
    </div>
  );
}
