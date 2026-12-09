import Sidebar from "../../components/Sidebar";
import { mustUser } from "../../lib/session";
import { newTicketCount } from "../../lib/tickets";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await mustUser();
  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar user={user} newTickets={newTicketCount()} />
      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
