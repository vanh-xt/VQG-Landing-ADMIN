import Link from "next/link";
import { notFound } from "next/navigation";
import PageHead from "../../../../components/PageHead";
import { StatusChip, fmtDate, kindLabel } from "../../../../components/ticket-ui";
import { fmtTime } from "../../../../components/time";
import { all } from "../../../../db";
import { mustUser } from "../../../../lib/session";
import { STATUS_LABEL, getTicket, type Status } from "../../../../lib/tickets";
import TicketActions from "./TicketActions";

const EVENT: Record<string, (e: { from_value: string | null; to_value: string | null }) => string> = {
  created: () => "Khách gửi đơn từ web",
  status: (e) => `Đổi trạng thái: ${STATUS_LABEL[e.from_value as Status] ?? e.from_value} → ${STATUS_LABEL[e.to_value as Status] ?? e.to_value}`,
  assign: (e) => (e.to_value ? `Giao cho ${e.to_value}` : "Bỏ người phụ trách"),
  note: () => "Ghi chú nội bộ",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await mustUser();
  const t = getTicket(Number((await params).id));
  if (!t) notFound();
  const staff = all<{ id: number; name: string }>("SELECT id, name FROM users WHERE active = 1 ORDER BY name");
  const others = t.history.filter((h) => h.id !== t.id);
  return (
    <>
      <PageHead title={`Đơn #${t.id} · ${t.name}`} crumbs={["Đơn liên hệ"]} actions={<StatusChip s={t.status} />} />
      <div className="grid gap-6 p-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="card p-5">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Họ tên", t.name],
                ["Điện thoại", <a key="p" href={`tel:${t.phone}`} className="font-medium text-moss-deep hover:underline">{t.phone}</a>],
                ["Email", t.email ? <a key="e" href={`mailto:${t.email}`} className="hover:underline">{t.email}</a> : "—"],
                ["Loại yêu cầu", kindLabel(t.kind)],
                ["Ngày dự kiến", fmtDate(t.visit_date) || "—"],
                ["Số người", t.people ?? "—"],
                ["Chủ đề", t.topic || "—"],
                ["Gửi lúc", `${fmtTime(t.created_at)} · từ ${t.source_page || "web"}${t.lang === "en" ? " (bản tiếng Anh)" : ""}`],
              ].map(([k, v]) => (
                <div key={String(k)}><dt className="text-xs text-ink/50">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <div className="mt-4 rounded-lg bg-paper p-4 text-sm leading-relaxed whitespace-pre-wrap">{t.message || <span className="text-ink/40">(Khách không ghi lời nhắn)</span>}</div>
          </section>
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Dòng thời gian</h2>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {t.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className={`absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full ${e.type === "note" ? "bg-sky-500" : e.type === "status" ? "bg-moss-deep" : "bg-ink/30"}`} />
                  <p className="text-sm"><span className="font-medium">{EVENT[e.type]?.(e) ?? e.type}</span></p>
                  {e.note && <p className="mt-1 rounded-md bg-paper px-3 py-2 text-sm whitespace-pre-wrap">{e.note}</p>}
                  <p className="text-xs text-ink/45">{fmtTime(e.at)}{e.user_name ? ` · ${e.user_name}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="space-y-6">
          <TicketActions id={t.id} status={t.status} assignee={t.assignee_id} staff={staff} meId={me.id} />
          <section className="card p-5 text-sm">
            <h2 className="mb-2 font-semibold">Khách này</h2>
            <p><Link href={`/khach-hang/${t.customer_id}`} className="text-moss-deep hover:underline">Xem hồ sơ khách →</Link></p>
            <p className="mt-3 mb-1 text-xs text-ink/50">{others.length ? `${others.length} đơn khác` : "Lần đầu liên hệ"}</p>
            <ul className="space-y-1.5">
              {others.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2">
                  <Link href={`/don-lien-he/${h.id}`} className="truncate hover:underline">#{h.id} · {h.topic || kindLabel(h.kind)}</Link>
                  <StatusChip s={h.status} />
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
