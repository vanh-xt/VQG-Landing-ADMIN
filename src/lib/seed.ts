/**
 * Nạp nội dung ban đầu từ code web khách (src/data/*). Chỉ nạp khi bảng content còn trống,
 * trừ khi force (xoá sạch nội dung + lịch sử rồi nạp lại).
 */
import { db, run, tx, one } from "../db";
import { SETTINGS_GRP, SETTINGS_SLUG, slugify } from "../shared/groups";
import { kvSet, pruneEn, saveItem } from "./content";

type Obj = Record<string, unknown>;
export type WebData = {
  SITE: Obj;
  STATS: Obj[];
  ROUTES: Obj[];
  PLACES: Obj[];
  SERVICES: Record<string, { items: Obj[] }>;
  AMENITIES: Obj[];
  NEWS: Obj[];
  SPECIES: Obj[];
  CONSERVATION_WORK: Obj[];
  ENGLISH: Map<string, string>;
  P: Record<string, Obj>;
};

/** Bản tiếng Anh cùng khuôn: chuỗi nào có trong từ điển english.ts thì dịch, còn lại để trống */
export function translateDeep(v: unknown, dict: Map<string, string>): unknown {
  if (typeof v === "string") return dict.get(v) ?? "";
  if (Array.isArray(v)) return v.map((x) => translateDeep(x, dict));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, translateDeep(x, dict)]));
  return undefined;
}

export function seedFromWeb(w: WebData, { force = false } = {}) {
  const count = one<{ n: number }>("SELECT COUNT(*) n FROM content")?.n ?? 0;
  if (count && !force) return { skipped: true, count };
  return tx(db(), () => {
    if (force) {
      run("DELETE FROM content");
      run("DELETE FROM revisions");
    }
    kvSet("english", Object.fromEntries(w.ENGLISH));
    kvSet("photos", w.P);
    let n = 0;
    const add = (grp: string, items: Obj[], titleKey: string) => {
      const used = new Set<string>();
      for (const raw of items) {
        const { slug: s, ...data } = raw;
        let slug = (s as string) || slugify(String(raw[titleKey]));
        for (let i = 2; used.has(slug); i++) slug = `${slugify(String(raw[titleKey]))}-${i}`;
        used.add(slug);
        saveItem(grp, { slug, data, en: pruneEn(translateDeep(data, w.ENGLISH)) ?? {} }, null);
        n++;
      }
    };
    saveItem(SETTINGS_GRP, { slug: SETTINGS_SLUG, data: { site: w.SITE, stats: w.STATS }, en: pruneEn(translateDeep({ site: w.SITE, stats: w.STATS }, w.ENGLISH)) ?? {} }, null);
    add("tuyen-tham-quan", w.ROUTES, "title");
    add("diem-tham-quan", w.PLACES, "name");
    for (const k of ["luu-tru", "an-uong", "mua-sam", "dua-don"]) add(k, w.SERVICES[k].items, "name");
    add("tien-ich", w.AMENITIES, "title");
    add("tin-tuc", w.NEWS, "title");
    add("loai-chim", w.SPECIES, "name");
    add("bao-ton", w.CONSERVATION_WORK, "title");
    // trang (trang-web/*): không nạp – ô trống thì web dùng chữ mặc định trong pages-def
    return { skipped: false, count: n + 1 };
  });
}
