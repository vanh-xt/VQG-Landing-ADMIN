"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGE_TREE, type TreeNode } from "../shared/pages-def";

type Item = { href: string; label: string; badge?: number };

function NavLink({ href, label, badge, depth = 0 }: Item & { depth?: number }) {
  const path = usePathname();
  const active = href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`flex items-center justify-between rounded-md py-1.5 pr-2 text-[13px] transition ${active ? "bg-white/12 font-medium text-white" : "text-white/65 hover:bg-white/6 hover:text-white"}`}
      style={{ paddingLeft: 10 + depth * 14 }}
      aria-current={active ? "page" : undefined}
    >
      <span className="truncate">{label}</span>
      {!!badge && <span className="chip bg-red-500 text-white">{badge}</span>}
    </Link>
  );
}

function Tree({ nodes, depth = 0 }: { nodes: TreeNode[]; depth?: number }) {
  return nodes.map((n) =>
    n.children ? (
      <div key={n.id}>
        <p className="py-1.5 text-[13px] text-white/40" style={{ paddingLeft: 10 + depth * 14 }}>{n.name}</p>
        <Tree nodes={n.children} depth={depth + 1} />
      </div>
    ) : (
      <NavLink key={n.id} href={n.settings ? "/cai-dat" : `/trang/${n.page}`} label={n.name} depth={depth} />
    ),
  );
}

export default function Sidebar({ user, newTickets }: { user: { name: string; role: string }; newTickets: number }) {
  return (
    <aside className="flex h-dvh w-60 shrink-0 flex-col bg-ink text-white">
      <div className="px-4 pt-5 pb-4">
        <p className="text-[11px] tracking-wider text-moss uppercase">Xuân Thủy</p>
        <p className="text-base font-semibold">Quản trị web</p>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
        <NavLink href="/" label="Tổng quan" />
        <NavLink href="/don-lien-he" label="Đơn liên hệ" badge={newTickets} />
        <NavLink href="/khach-hang" label="Khách hàng" />
        <p className="px-2.5 pt-4 pb-1 text-[11px] tracking-wider text-white/35 uppercase">Nội dung web</p>
        <Tree nodes={PAGE_TREE} />
        <p className="px-2.5 pt-4 pb-1 text-[11px] tracking-wider text-white/35 uppercase">Hệ thống</p>
        <NavLink href="/thu-vien" label="Thư viện ảnh" />
        {user.role === "admin" && <NavLink href="/tai-khoan" label="Tài khoản" />}
      </nav>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs">
        <div className="min-w-0">
          <p className="truncate font-medium">{user.name}</p>
          <p className="text-white/45">{user.role === "admin" ? "Quản trị" : "Nhân viên"}</p>
        </div>
        <button
          className="rounded-md px-2 py-1 text-white/60 hover:bg-white/10 hover:text-white"
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" });
            location.href = "/login";
          }}
        >
          Thoát
        </button>
      </div>
    </aside>
  );
}
