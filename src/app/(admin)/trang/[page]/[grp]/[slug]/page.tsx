import { notFound } from "next/navigation";
import ItemForm from "../../../../../../components/ItemForm";
import PageHead from "../../../../../../components/PageHead";
import { getItem } from "../../../../../../lib/content";
import { mustUser } from "../../../../../../lib/session";
import { photoCatalog } from "../../../../../../lib/view";
import { PAGE_GRP, getPath, groupById, type Photo } from "../../../../../../shared/groups";
import { PAGE_DEFS } from "../../../../../../shared/pages-def";

const today = () => new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Ho_Chi_Minh" });
const newDefaults = (grp: string): Record<string, unknown> =>
  grp === "diem-tham-quan" ? { kind: "rung" } : grp === "tien-ich" ? { icon: "parking" } : grp === "tin-tuc" ? { date: today(), time: new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }) } : {};

export default async function Page({ params }: { params: Promise<{ page: string; grp: string; slug: string }> }) {
  await mustUser();
  const { page, grp, slug } = await params;
  const g = groupById(grp);
  const def = PAGE_DEFS.find((d) => d.id === page);
  if (!g || !def || g.page !== page) notFound();
  const isNew = slug === "moi";
  const it = isNew ? null : getItem(grp, slug);
  if (!isNew && !it) notFound();
  const photos = photoCatalog();
  // Ảnh bản đồ để đặt ghim: ảnh của trang Bản đồ (đã sửa) hoặc ảnh mặc định
  let mapPhoto: Photo | undefined;
  if (g.fields.some((f) => f.kind === "pin")) {
    const map = getItem(PAGE_GRP, "ban-do");
    const def = PAGE_DEFS.find((d) => d.id === "ban-do")!.fields.find((f) => f.key === "bg") as { def: string };
    mapPhoto = (map?.data.bg as Photo | undefined) ?? photos[def.def];
  }
  const base = `/trang/${page}/${grp}`;
  const title = isNew ? `Thêm ${g.one}` : String(getPath(it!.data, g.titleKey) ?? slug);
  return (
    <>
      <PageHead title={title} crumbs={["Nội dung web", def.name, g.name]} />
      <ItemForm
        key={it?.version ?? "new"}
        grp={grp}
        fields={g.fields}
        item={it ? { slug: it.slug, data: it.data, en: it.en, version: it.version, visible: it.visible } : { slug: "", data: newDefaults(grp), en: {}, visible: true }}
        isNew={isNew}
        detailPath={g.detailPath}
        titleKey={g.titleKey}
        photos={photos}
        mapPhoto={mapPhoto}
        editBase={`${base}/`}
        backHref={`/trang/${page}?tab=${grp}`}
      />
    </>
  );
}
