import Link from "next/link";
import PageHead from "../../components/PageHead";
import { summary } from "../../lib/analytics";
import { one } from "../../db";
import { mustUser } from "../../lib/session";
import { OVERDUE_MS, statusCounts } from "../../lib/tickets";
import Traffic from "./Traffic";

export default async function Page() {
  const u = await mustUser();
  const s = summary(30);
  const c = statusCounts();
  const overdue = one<{ n: number }>("SELECT COUNT(*) n FROM tickets WHERE status = 'new' AND created_at < ?", Date.now() - OVERDUE_MS)!.n;
  const mine = one<{ n: number }>("SELECT COUNT(*) n FROM tickets WHERE assignee_id = ? AND status IN ('received','processing')", u.id)!.n;
  const today = s.days.at(-1)!;
  const tiles: [string, string | number, string, string?][] = [
    ["Khách hôm nay", today.visitors.toLocaleString("vi-VN"), `${today.views.toLocaleString("vi-VN")} lượt xem`],
    ["Đang xem web", s.live, "trong 5 phút qua"],
    ["Đơn mới chưa nhận", c.new, overdue ? `${overdue} đơn quá 24 giờ` : "không có đơn quá hạn", "/don-lien-he?status=new"],
    ["Đơn đang xử lý", c.received + c.processing, `${mine} đơn bạn phụ trách`, "/don-lien-he?status=open"],
  ];
  return (
    <>
      <PageHead title={`Chào ${u.name}`} crumbs={["Tổng quan"]} />
      <div className="space-y-6 p-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map(([label, value, sub, href]) => {
            const body = (
              <>
                <p className="text-xs text-ink/55">{label}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
                <p className={`mt-1 text-xs ${label.startsWith("Đơn mới") && overdue ? "font-medium text-red-700" : "text-ink/50"}`}>{label.startsWith("Đơn mới") && overdue ? "⚠ " : ""}{sub}</p>
              </>
            );
            return href ? <Link key={label} href={href} className="card p-5 transition hover:border-ink/30">{body}</Link> : <div key={label} className="card p-5">{body}</div>;
          })}
        </div>
        <Traffic initial={s} />
      </div>
    </>
  );
}
