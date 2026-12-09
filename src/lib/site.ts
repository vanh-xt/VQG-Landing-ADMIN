/**
 * Ghép nội dung đang hiện thành /api/public/site đúng khuôn version 1 mà web đọc (web: src/lib/cms-types.ts).
 * Bản ?lang=en: cùng khuôn, chữ nào có tiếng Anh thì thay, không có thì giữ tiếng Việt.
 * Web ghép hai bản theo vị trí thành từ điển Việt → Anh, nên hai bản luôn cùng số phần tử, cùng thứ tự.
 */
import { all } from "../db";
import { PAGE_GRP, SETTINGS_GRP, SETTINGS_SLUG } from "../shared/groups";
import { PAGE_DEFS } from "../shared/pages-def";

type Lang = "vi" | "en";
type Obj = Record<string, unknown>;
type Row = { grp: string; slug: string; data: string; en: string };

/** Chồng bản Anh lên bản Việt: chuỗi Anh không rỗng thì dùng, còn lại giữ Việt */
export function mergeEn(vi: unknown, en: unknown): unknown {
  if (typeof vi === "string") return typeof en === "string" && en.trim() ? en : vi;
  if (Array.isArray(vi)) return vi.map((v, i) => mergeEn(v, Array.isArray(en) ? en[i] : undefined));
  if (vi && typeof vi === "object") {
    const e = en && typeof en === "object" ? (en as Obj) : {};
    return Object.fromEntries(Object.entries(vi).map(([k, v]) => [k, mergeEn(v, e[k])]));
  }
  return vi;
}

/** Ảnh tải lên lưu dạng "/api/media/<id>": web ở máy khác nên phải thành địa chỉ đầy đủ */
function absolutize(v: unknown, base: string): unknown {
  // ảnh chèn trong thân bài: "![mô tả](/api/media/…)"
  if (typeof v === "string") return v.includes("](/api/media/") ? v.replaceAll("](/api/media/", `](${base}/api/media/`) : v;
  if (Array.isArray(v)) return v.map((x) => absolutize(x, base));
  if (v && typeof v === "object") {
    const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, absolutize(x, base)]));
    for (const k of ["id", "url"]) if (typeof o[k] === "string" && (o[k] as string).startsWith("/api/media/")) o[k] = base + o[k];
    return o;
  }
  return v;
}

/** Bỏ ô rỗng (chuỗi trống, null) để web dùng giá trị mặc định / bỏ qua */
const clean = (o: Obj) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== null && v !== undefined));

export function buildSite(lang: Lang, publicBase = process.env.ADMIN_PUBLIC_URL ?? "http://localhost:3001") {
  const rows = all<Row>("SELECT grp, slug, data, en FROM content WHERE visible = 1 ORDER BY grp, position, slug");
  const pick = (r: Row): Obj => {
    const vi = JSON.parse(r.data) as Obj;
    return (lang === "en" ? mergeEn(vi, JSON.parse(r.en)) : vi) as Obj;
  };
  const by = (grp: string) => rows.filter((r) => r.grp === grp).map((r) => ({ slug: r.slug, ...pick(r) }) as Obj);

  const settingsRow = rows.find((r) => r.grp === SETTINGS_GRP && r.slug === SETTINGS_SLUG);
  const settings = settingsRow ? pick(settingsRow) : null;

  const pages: Record<string, Obj> = {};
  for (const r of rows.filter((r) => r.grp === PAGE_GRP)) if (PAGE_DEFS.some((d) => d.id === r.slug)) pages[r.slug] = clean(pick(r));

  const servicePage = (k: string) => {
    const p = pages[k];
    if (!p) return null;
    return { title: (p.title1 as string) ?? "", lead: (p.lead as string) ?? "", bg: (p.bg as Obj) ?? null };
  };

  const photoOrNull = (o: Obj, k: string) => (o[k] ? o[k] : null);
  const site: {
    version: 1;
    lang: Lang;
    generatedAt: string;
    site: Obj | null;
    stats: Obj[];
    texts: Record<string, string>;
    servicePages: Record<string, { title: string; lead: string; bg: Obj | null } | null>;
    routes: Obj[];
    places: Obj[];
    services: Record<string, Obj[]>;
    amenities: Obj[];
    news: Obj[];
    species: Obj[];
    conservation: Obj[];
    pages: Record<string, Obj>;
  } = {
    version: 1,
    lang,
    generatedAt: new Date().toISOString(),
    site: settings ? (settings.site as Obj) : null,
    stats: settings ? ((settings.stats as Obj[]) ?? []) : [],
    texts: {},
    servicePages: Object.fromEntries(["luu-tru", "an-uong", "mua-sam", "dua-don", "tien-ich"].map((k) => [k, servicePage(k)])),
    routes: by("tuyen-tham-quan").map((r) => ({ schedule: [], ...r, photo: photoOrNull(r, "photo"), detailPhoto: r.detailPhoto ?? r.photo ?? null })),
    places: by("diem-tham-quan").map((p) => ({ body: [], facts: [], ...p, photo: photoOrNull(p, "photo"), detailPhoto: p.detailPhoto ?? p.photo ?? null, pin: p.pin ?? null })),
    services: Object.fromEntries(["luu-tru", "an-uong", "mua-sam", "dua-don"].map((k) => [k, by(k).map((s) => clean(s))])),
    amenities: by("tien-ich"),
    news: by("tin-tuc").map((n) => {
      const out = clean(n);
      // video: chưa từng đặt → bỏ khoá (web giữ video mẫu nếu có); đặt rồi gỡ (null) → null
      if ("video" in n) out.video = n.video ?? null;
      return out;
    }),
    species: by("loai-chim").map((s) => ({ facts: [], ...s })),
    conservation: by("bao-ton"),
    pages,
  };
  return absolutize(site, publicBase.replace(/\/$/, "")) as typeof site;
}
