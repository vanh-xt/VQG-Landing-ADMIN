import PageHead from "../../../components/PageHead";
import { listMedia, toPhoto, usedBy } from "../../../lib/media";
import { mustUser } from "../../../lib/session";
import Library from "./Library";

export default async function Page() {
  await mustUser();
  const items = listMedia().map((m) => ({ ...m, photo: toPhoto(m), used: usedBy(m.id).length }));
  return (
    <>
      <PageHead title="Thư viện ảnh" crumbs={["Hệ thống"]} />
      <div className="p-8"><Library items={items} /></div>
    </>
  );
}
