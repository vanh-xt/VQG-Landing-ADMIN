import Link from "next/link";
import { notFound } from "next/navigation";
import ItemForm from "../../../../components/ItemForm";
import ListTable from "../../../../components/ListTable";
import PageHead from "../../../../components/PageHead";
import { getItem, listItems } from "../../../../lib/content";
import { mustUser } from "../../../../lib/session";
import { englishDict, photoCatalog } from "../../../../lib/view";
import { PAGE_GRP, getPath, groupsOfPage, pageFields, type Photo } from "../../../../shared/groups";
import { PAGE_DEFS } from "../../../../shared/pages-def";

export default async function Page({ params, searchParams }: { params: Promise<{ page: string }>; searchParams: Promise<{ tab?: string }> }) {
  await mustUser();
  const { page } = await params;
  const def = PAGE_DEFS.find((d) => d.id === page);
  if (!def) notFound();
  const groups = groupsOfPage(page);
  const tab = (await searchParams).tab ?? (groups[0]?.id ?? "noi-dung");
  const photos = photoCatalog();
  const tabs = [...groups.map((g) => ({ id: g.id, name: g.name })), { id: "noi-dung", name: "Chữ và ảnh của trang" }];

  let body: React.ReactNode;
  const g = groups.find((x) => x.id === tab);
  if (g) {
    const rows = listItems(g.id).map((it) => ({
      slug: it.slug,
      title: [getPath(it.data, g.titleKey), g.id === "tuyen-tham-quan" ? it.data.titleItalic : ""].filter(Boolean).join(" "),
      photo: (it.data.photo as Photo | undefined) ?? null,
      visible: it.visible,
      updated_at: it.updated_at,
      sub: g.id === "tin-tuc" ? `${it.data.date ?? ""} · ${it.data.tag ?? ""}` : g.detailPath ? `${g.detailPath}${it.slug}/` : undefined,
    }));
    body = <div className="p-8"><ListTable grp={g.id} rows={rows} base={`/trang/${page}/${g.id}`} one={g.one} webBase={g.detailPath} /></div>;
  } else {
    const it = getItem(PAGE_GRP, page);
    const fields = pageFields(page);
    const en = englishDict();
    // EN chưa nhập: hiện bản dịch có sẵn của chữ mặc định (english.ts)
    const enInit: Record<string, unknown> = { ...(it?.en ?? {}) };
    for (const f of fields) if ((f.kind === "text" || f.kind === "textarea" || f.kind === "rich") && enInit[f.key] === undefined) {
      const viv = (it?.data[f.key] as string | undefined) || (f.def as string);
      if (viv && en[viv]) enInit[f.key] = en[viv];
    }
    const dataInit: Record<string, unknown> = { ...(it?.data ?? {}) };
    for (const f of fields) if ((f.kind === "text" || f.kind === "textarea" || f.kind === "rich") && dataInit[f.key] === undefined) dataInit[f.key] = f.def;
    body = (
      <ItemForm
        key={it?.version ?? 0}
        grp={PAGE_GRP}
        fields={fields}
        sections={def.sections.filter((s) => fields.some((f) => f.section === s.key))}
        item={{ slug: page, data: dataInit, en: enInit, version: it?.version, visible: true }}
        photos={photos}
        webPath={def.path}
        canDelete={false}
      />
    );
  }

  return (
    <>
      <PageHead
        title={def.name}
        crumbs={["Nội dung web"]}
        actions={<a className="btn" href={(process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000") + def.path} target="_blank" rel="noreferrer">Mở trang trên web ↗</a>}
      />
      {tabs.length > 1 && (
        <nav className="flex gap-1 border-b border-line bg-white px-8">
          {tabs.map((t) => (
            <Link key={t.id} href={`/trang/${page}?tab=${t.id}`} className={`-mb-px border-b-2 px-3 py-2.5 text-sm ${t.id === tab ? "border-ink font-medium" : "border-transparent text-ink/55 hover:text-ink"}`}>{t.name}</Link>
          ))}
        </nav>
      )}
      {body}
    </>
  );
}
