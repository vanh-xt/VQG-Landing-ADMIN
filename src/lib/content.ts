/**
 * Lưu / đọc nội dung web. Mỗi lần ghi:
 *   - kiểm dữ liệu theo khung nhóm,
 *   - so version (hai người cùng sửa → người lưu sau nhận 409, không ghi đè),
 *   - ghi một bản lịch sử.
 */
import { all, db, one, run, tx } from "../db";
import { GROUPS, PAGE_GRP, SETTINGS, SETTINGS_GRP, SETTINGS_SLUG, groupById, pageFields, slugify, type Field } from "../shared/groups";
import { PAGE_DEFS } from "../shared/pages-def";
import { HttpError } from "./http";
import { dataSchema, enSchema } from "./schema";

export type Item = { grp: string; slug: string; position: number; visible: boolean; data: Record<string, unknown>; en: Record<string, unknown>; version: number; updated_at: number; updated_by: number | null };
type Row = Omit<Item, "visible" | "data" | "en"> & { visible: number; data: string; en: string };

const toItem = (r: Row): Item => ({ ...r, visible: !!r.visible, data: JSON.parse(r.data), en: JSON.parse(r.en) });

export function fieldsOf(grp: string, slug: string): Field[] {
  if (grp === SETTINGS_GRP) return SETTINGS;
  if (grp === PAGE_GRP) {
    if (!PAGE_DEFS.some((p) => p.id === slug)) throw new HttpError(400, "Không có trang này");
    return pageFields(slug);
  }
  const g = groupById(grp);
  if (!g) throw new HttpError(400, "Không có nhóm nội dung này");
  return g.fields;
}

export function getItem(grp: string, slug: string): Item | null {
  const r = one<Row>("SELECT * FROM content WHERE grp = ? AND slug = ?", grp, slug);
  return r ? toItem(r) : null;
}

export function listItems(grp: string): Item[] {
  return all<Row>("SELECT * FROM content WHERE grp = ? ORDER BY position, slug", grp).map(toItem);
}

function snapshot(it: Item, action: string, by: number | null) {
  run(
    "INSERT INTO revisions (grp, slug, version, action, visible, data, en, at, by_user) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    it.grp, it.slug, it.version, action, it.visible ? 1 : 0, JSON.stringify(it.data), JSON.stringify(it.en), it.updated_at, by,
  );
}

/** Bỏ chuỗi rỗng, mảng / object rỗng trong bản tiếng Anh cho gọn */
export function pruneEn(v: unknown): unknown {
  if (typeof v === "string") return v.trim() ? v : undefined;
  if (Array.isArray(v)) {
    const a = v.map(pruneEn);
    // giữ đúng vị trí phần tử (bản Anh ghép với bản Việt theo thứ tự)
    return a.some((x) => x !== undefined) ? a.map((x, i) => x ?? (typeof v[i] === "string" ? "" : {})) : undefined;
  }
  if (v && typeof v === "object") {
    const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pruneEn(x)]).filter(([, x]) => x !== undefined));
    return Object.keys(o).length ? o : undefined;
  }
  return undefined;
}

export type SaveInput = { slug?: string; data: unknown; en?: unknown; visible?: boolean; version?: number };

/** Tạo (version bỏ trống) hoặc sửa (phải gửi version đang có) */
export function saveItem(grp: string, input: SaveInput, by: number | null, now = Date.now()): Item {
  const isSingle = grp === PAGE_GRP || grp === SETTINGS_GRP;
  const g = groupById(grp);
  let slug = input.slug?.trim() ?? "";
  const fields = fieldsOf(grp, isSingle ? slug : "");
  const data = dataSchema(fields).parse(input.data ?? {}) as Record<string, unknown>;
  const en = (pruneEn(enSchema(fields).parse(input.en ?? {})) ?? {}) as Record<string, unknown>;
  if (!isSingle) {
    if (!slug) slug = slugify(String(data[g!.titleKey] ?? ""));
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) throw new HttpError(400, "Đường dẫn (slug) chỉ gồm chữ thường không dấu, số và gạch nối");
  }
  return tx(db(), () => {
    const cur = getItem(grp, slug);
    if (input.version === undefined) {
      if (cur && !isSingle) throw new HttpError(409, `Đã có bài với đường dẫn «${slug}». Đổi tên hoặc đường dẫn khác.`);
      if (cur && isSingle) throw new HttpError(409, "Bản ghi đã có, hãy tải lại trang", { version: cur.version });
      const pos = (one<{ p: number | null }>("SELECT MAX(position) p FROM content WHERE grp = ?", grp)?.p ?? -1) + 1;
      const it: Item = { grp, slug, position: pos, visible: input.visible ?? true, data, en, version: 1, updated_at: now, updated_by: by };
      run("INSERT INTO content (grp, slug, position, visible, data, en, version, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)", grp, slug, pos, it.visible ? 1 : 0, JSON.stringify(data), JSON.stringify(en), now, by);
      snapshot(it, "create", by);
      return it;
    }
    if (!cur) throw new HttpError(404, "Bài này đã bị xoá");
    if (cur.version !== input.version) throw new HttpError(409, "Người khác vừa lưu bài này. Tải lại để xem bản mới rồi sửa tiếp.", { version: cur.version });
    const it: Item = { ...cur, data, en, visible: input.visible ?? cur.visible, version: cur.version + 1, updated_at: now, updated_by: by };
    run("UPDATE content SET data = ?, en = ?, visible = ?, version = ?, updated_at = ?, updated_by = ? WHERE grp = ? AND slug = ?", JSON.stringify(data), JSON.stringify(en), it.visible ? 1 : 0, it.version, now, by, grp, slug);
    snapshot(it, "update", by);
    return it;
  });
}

export function setVisible(grp: string, slug: string, visible: boolean, by: number | null) {
  return tx(db(), () => {
    const cur = getItem(grp, slug);
    if (!cur) throw new HttpError(404, "Không có bài này");
    const it = { ...cur, visible, version: cur.version + 1, updated_at: Date.now(), updated_by: by };
    run("UPDATE content SET visible = ?, version = ?, updated_at = ?, updated_by = ? WHERE grp = ? AND slug = ?", visible ? 1 : 0, it.version, it.updated_at, by, grp, slug);
    snapshot(it, visible ? "show" : "hide", by);
    return it;
  });
}

export function deleteItem(grp: string, slug: string, by: number | null) {
  if (grp === PAGE_GRP || grp === SETTINGS_GRP) throw new HttpError(400, "Không xoá được trang hay cài đặt chung");
  tx(db(), () => {
    const cur = getItem(grp, slug);
    if (!cur) throw new HttpError(404, "Không có bài này");
    snapshot({ ...cur, updated_at: Date.now() }, "delete", by);
    run("DELETE FROM content WHERE grp = ? AND slug = ?", grp, slug);
  });
}

/** Sắp lại thứ tự: slugs là toàn bộ bài của nhóm theo thứ tự mới */
export function reorder(grp: string, slugs: string[]) {
  tx(db(), () => {
    const have = listItems(grp).map((i) => i.slug).sort();
    if (JSON.stringify([...slugs].sort()) !== JSON.stringify(have)) throw new HttpError(409, "Danh sách đã thay đổi, tải lại rồi sắp xếp lại");
    slugs.forEach((s, i) => run("UPDATE content SET position = ? WHERE grp = ? AND slug = ?", i, grp, s));
  });
}

export type Revision = { id: number; version: number; action: string; visible: number; at: number; by_name: string | null };
export function revisions(grp: string, slug: string): Revision[] {
  return all<Revision>(
    "SELECT r.id, r.version, r.action, r.visible, r.at, u.name by_name FROM revisions r LEFT JOIN users u ON u.id = r.by_user WHERE grp = ? AND slug = ? ORDER BY r.id DESC LIMIT 100",
    grp, slug,
  );
}

/** Khôi phục bản cũ (kể cả bài đã xoá): ghi thành phiên bản mới */
export function restore(revId: number, by: number | null): Item {
  const r = one<{ grp: string; slug: string; data: string; en: string; visible: number }>("SELECT grp, slug, data, en, visible FROM revisions WHERE id = ?", revId);
  if (!r) throw new HttpError(404, "Không có bản lịch sử này");
  return tx(db(), () => {
    const cur = getItem(r.grp, r.slug);
    const it = saveItem(r.grp, { slug: r.slug, data: JSON.parse(r.data), en: JSON.parse(r.en), visible: !!r.visible, version: cur?.version }, by);
    run("UPDATE revisions SET action = 'restore' WHERE id = (SELECT MAX(id) FROM revisions WHERE grp = ? AND slug = ?)", r.grp, r.slug);
    return it;
  });
}

export const kvGet = <T>(key: string): T | null => {
  const r = one<{ value: string }>("SELECT value FROM kv WHERE key = ?", key);
  return r ? (JSON.parse(r.value) as T) : null;
};
export const kvSet = (key: string, v: unknown) => run("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, JSON.stringify(v));

export const ALL_GROUP_IDS = GROUPS.map((g) => g.id);
