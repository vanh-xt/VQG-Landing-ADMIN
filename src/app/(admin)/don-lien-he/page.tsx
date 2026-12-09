import Link from "next/link";
import PageHead from "../../../components/PageHead";
import { StatusChip, fmtDate, kindLabel } from "../../../components/ticket-ui";
import { fmtTime } from "../../../components/time";
import { mustUser } from "../../../lib/session";
import { KINDS, PAGE_SIZE, STATUSES, STATUS_LABEL, listTickets, statusCounts } from "../../../lib/tickets";

type SP = { status?: string; kind?: string; q?: string; from?: string; to?: string; assignee?: string; page?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await mustUser();
  const sp = await searchParams;
  const status = sp.status ?? "open";
  const r = listTickets({ ...sp, status, assignee: sp.assignee === "me" ? String(u.id) : sp.assignee, page: Number(sp.page) || 1 });
  const counts = statusCounts();
  const href = (patch: Partial<SP>) => "/don-lien-he?" + new URLSearchParams(Object.entries({ ...sp, status, page: undefined, ...patch }).filter(([, v]) => v) as [string, string][]).toString();
  const tabs = [["open", "Đang mở", counts.new + counts.received + counts.processing], ...STATUSES.map((s) => [s, STATUS_LABEL[s], counts[s]]), ["all", "Tất cả", Object.values(counts).reduce((a, b) => a + b, 0)]] as [string, string, number][];
  const pages = Math.ceil(r.total / PAGE_SIZE);
  return (
    <>
      <PageHead title="Đơn liên hệ" crumbs={["Khách gửi từ trang Liên hệ của web"]} />
      <nav className="flex flex-wrap gap-1 border-b border-line bg-white px-8">
        {tabs.map(([k, l, n]) => (
          <Link key={k} href={href({ status: k })} className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm ${status === k ? "border-ink font-medium" : "border-transparent text-ink/55 hover:text-ink"}`}>
            {l} <span className={`chip ${k === "new" && n ? "bg-red-500 text-white" : "bg-paper text-ink/60"}`}>{n}</span>
          </Link>
        ))}
      </nav>
      <div className="space-y-4 p-8">
        <form className="flex flex-wrap items-end gap-2" action="/don-lien-he">
          <input type="hidden" name="status" value={status} />
          <label><span className="label">Tìm</span><input name="q" defaultValue={sp.q} placeholder="Tên, SĐT, email, nội dung…" className="input w-64" /></label>
          <label><span className="label">Loại yêu cầu</span>
            <select name="kind" defaultValue={sp.kind ?? ""} className="input w-48"><option value="">Tất cả</option>{Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <label><span className="label">Từ ngày</span><input type="date" name="from" defaultValue={sp.from} className="input w-40" /></label>
          <label><span className="label">Đến ngày</span><input type="date" name="to" defaultValue={sp.to} className="input w-40" /></label>
          <label className="flex h-9 items-center gap-2 text-sm"><input type="checkbox" name="assignee" value="me" defaultChecked={sp.assignee === "me"} /> Đơn của tôi</label>
          <button className="btn btn-primary">Lọc</button>
          <Link href="/don-lien-he" className="btn">Bỏ lọc</Link>
        </form>
        <div className="card overflow-hidden">
          <table className="table">
            <thead><tr><th className="w-16">Mã</th><th>Khách</th><th>Yêu cầu</th><th className="w-36">Ngày đi · số người</th><th className="w-32">Trạng thái</th><th className="w-36">Phụ trách</th><th className="w-36">Gửi lúc</th></tr></thead>
            <tbody>
              {r.items.map((t) => (
                <tr key={t.id} className={t.overdue ? "bg-red-50/60" : ""}>
                  <td><Link href={`/don-lien-he/${t.id}`} className="font-mono text-xs hover:underline">#{t.id}</Link></td>
                  <td><Link href={`/don-lien-he/${t.id}`} className="font-medium hover:underline">{t.name}</Link><p className="text-xs text-ink/50">{t.phone}{t.lang === "en" ? " · EN" : ""}</p></td>
                  <td className="max-w-md"><p className="text-xs text-ink/50">{kindLabel(t.kind)}</p><p className="line-clamp-1">{t.topic || t.message || "—"}</p></td>
                  <td className="text-xs">{fmtDate(t.visit_date) || "—"}{t.people ? ` · ${t.people} người` : ""}</td>
                  <td><StatusChip s={t.status} />{t.overdue && <p className="mt-0.5 text-[11px] font-medium text-red-700">Quá 24 giờ chưa nhận</p>}</td>
                  <td className="text-xs">{t.assignee_name ?? <span className="text-ink/35">Chưa giao</span>}</td>
                  <td className="text-xs text-ink/55">{fmtTime(t.created_at)}</td>
                </tr>
              ))}
              {!r.items.length && <tr><td colSpan={7} className="py-12 text-center text-ink/45">Không có đơn nào.</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center gap-2 text-sm">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => <Link key={n} href={href({ page: String(n) })} className={`btn btn-sm ${n === r.page ? "btn-primary" : ""}`}>{n}</Link>)}
            <span className="text-ink/50">{r.total} đơn</span>
          </div>
        )}
      </div>
    </>
  );
}
