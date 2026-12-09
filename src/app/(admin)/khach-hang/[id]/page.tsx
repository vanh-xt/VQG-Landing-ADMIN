import Link from "next/link";
import { notFound } from "next/navigation";
import PageHead from "../../../../components/PageHead";
import { StatusChip, fmtDate, kindLabel } from "../../../../components/ticket-ui";
import { fmtTime } from "../../../../components/time";
import { mustUser } from "../../../../lib/session";
import { getCustomer } from "../../../../lib/tickets";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await mustUser();
  const c = getCustomer(Number((await params).id));
  if (!c) notFound();
  return (
    <>
      <PageHead title={c.name} crumbs={["Khách hàng"]} />
      <div className="space-y-6 p-8">
        <section className="card grid gap-4 p-5 text-sm sm:grid-cols-4">
          <div><p className="text-xs text-ink/50">Điện thoại</p><a href={`tel:${c.phone}`} className="font-medium text-moss-deep">{c.phone}</a></div>
          <div><p className="text-xs text-ink/50">Email</p><p>{c.email || "—"}</p></div>
          <div><p className="text-xs text-ink/50">Liên hệ lần đầu</p><p>{fmtTime(c.first_at)}</p></div>
          <div><p className="text-xs text-ink/50">Số đơn</p><p>{c.tickets.length}</p></div>
        </section>
        <div className="card overflow-hidden">
          <table className="table">
            <thead><tr><th className="w-16">Mã</th><th>Yêu cầu</th><th className="w-40">Ngày đi · số người</th><th className="w-32">Trạng thái</th><th className="w-36">Phụ trách</th><th className="w-40">Gửi lúc</th></tr></thead>
            <tbody>
              {c.tickets.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/don-lien-he/${t.id}`} className="font-mono text-xs hover:underline">#{t.id}</Link></td>
                  <td><p className="text-xs text-ink/50">{kindLabel(t.kind)}</p><Link href={`/don-lien-he/${t.id}`} className="hover:underline">{t.topic || t.message.slice(0, 80) || "—"}</Link></td>
                  <td className="text-xs">{fmtDate(t.visit_date) || "—"}{t.people ? ` · ${t.people} người` : ""}</td>
                  <td><StatusChip s={t.status} /></td>
                  <td className="text-xs">{t.assignee_name ?? "—"}</td>
                  <td className="text-xs text-ink/55">{fmtTime(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
