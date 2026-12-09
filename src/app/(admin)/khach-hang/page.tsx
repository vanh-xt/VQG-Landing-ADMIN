import Link from "next/link";
import PageHead from "../../../components/PageHead";
import { fmtTime } from "../../../components/time";
import { mustUser } from "../../../lib/session";
import { listCustomers } from "../../../lib/tickets";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await mustUser();
  const q = (await searchParams).q ?? "";
  const list = listCustomers(q);
  return (
    <>
      <PageHead title="Khách hàng" crumbs={["Gom theo số điện thoại"]} />
      <div className="space-y-4 p-8">
        <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Tìm tên, SĐT, email…" className="input w-72" /><button className="btn btn-primary">Tìm</button></form>
        <div className="card overflow-hidden">
          <table className="table">
            <thead><tr><th>Khách</th><th>Điện thoại</th><th>Email</th><th className="w-24">Số đơn</th><th className="w-28">Đang mở</th><th className="w-40">Liên hệ gần nhất</th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/khach-hang/${c.id}`} className="font-medium hover:underline">{c.name}</Link></td>
                  <td>{c.phone}</td>
                  <td className="text-ink/70">{c.email || "—"}</td>
                  <td>{c.total}</td>
                  <td>{c.open ? <span className="chip bg-amber-100 text-amber-800">{c.open} đơn</span> : <span className="text-ink/35">—</span>}</td>
                  <td className="text-xs text-ink/55">{fmtTime(c.last_at)}</td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={6} className="py-12 text-center text-ink/45">Chưa có khách nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
