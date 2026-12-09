import PageHead from "../../../components/PageHead";
import { all } from "../../../db";
import { mustUser } from "../../../lib/session";
import Accounts from "./Accounts";

export default async function Page() {
  const me = await mustUser("admin");
  const users = all<{ id: number; email: string; name: string; role: "admin" | "staff"; active: number; locked_until: number }>(
    "SELECT id, email, name, role, active, locked_until FROM users ORDER BY id",
  );
  return (
    <>
      <PageHead title="Tài khoản" crumbs={["Hệ thống"]} />
      <div className="p-8"><Accounts users={users} meId={me.id} /></div>
    </>
  );
}
