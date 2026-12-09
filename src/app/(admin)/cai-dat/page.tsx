import ItemForm from "../../../components/ItemForm";
import PageHead from "../../../components/PageHead";
import { getItem } from "../../../lib/content";
import { mustUser } from "../../../lib/session";
import { photoCatalog } from "../../../lib/view";
import { SETTINGS, SETTINGS_GRP, SETTINGS_SLUG } from "../../../shared/groups";

export default async function Page() {
  await mustUser();
  const it = getItem(SETTINGS_GRP, SETTINGS_SLUG);
  return (
    <>
      <PageHead title="Cài đặt chung" crumbs={["Nội dung web"]} />
      <p className="px-8 pt-5 text-sm text-ink/55">Tên, liên hệ, giờ mở cửa và các con số dùng chung cho mọi trang của web (đầu trang, chân trang, trang Liên hệ, trang chủ).</p>
      <ItemForm
        key={it?.version ?? 0}
        grp={SETTINGS_GRP}
        fields={SETTINGS}
        item={{ slug: SETTINGS_SLUG, data: it?.data ?? {}, en: it?.en ?? {}, version: it?.version, visible: true }}
        photos={photoCatalog()}
        webPath="/"
        canDelete={false}
      />
    </>
  );
}
