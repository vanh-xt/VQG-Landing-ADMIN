/**
 * Khung dữ liệu của từng nhóm nội dung. Một chỗ khai báo dùng cho cả 3 việc:
 *   - vẽ form sửa (components/fields),
 *   - kiểm dữ liệu khi lưu (lib/schema.ts),
 *   - ghép ra /api/public/site (lib/site.ts).
 * Dữ liệu lưu đúng khuôn một phần tử của CmsSite (web: src/lib/cms-types.ts), trừ slug nằm ở cột riêng.
 * Ô có `en: true` thì form hiện thêm ô tiếng Anh. Khoá dạng "site.name" là đường dẫn lồng.
 */
import { PAGE_DEFS } from "./pages-def";

export type Photo = { id: string; alt: string; author: string; source?: string };

type Base = { key: string; label: string; hint?: string; required?: boolean };
export type SubField = { key: string; label: string; en?: boolean; max: number; width?: string; placeholder?: string };
export type Field =
  | (Base & { kind: "text" | "textarea"; max: number; en?: boolean })
  /** inline: một chuỗi, đoạn cách dòng trống, **đậm** *nghiêng* [link](url) – dùng cho ô rich của trang
   *  plain: mảng đoạn văn không định dạng – web hiện chữ trơn
   *  article: mảng khối – đoạn có định dạng, "## tiêu đề", "- danh sách", "> trích dẫn", "![alt](ảnh)" */
  | (Base & { kind: "rich"; mode: "inline" | "plain" | "article"; max: number; en?: boolean })
  | (Base & { kind: "image" })
  | (Base & { kind: "images"; max: number })
  | (Base & { kind: "video" })
  | (Base & { kind: "select"; options: { value: string; label: string }[] })
  | (Base & { kind: "date" | "time" })
  | (Base & { kind: "pin" })
  | (Base & { kind: "list"; item: SubField[]; max: number })
  | (Base & { kind: "cards"; max: number });

export type Group = {
  id: string;
  /** Tên số nhiều (tiêu đề bảng) và số ít (nút "+ Thêm …") */
  name: string;
  one: string;
  /** Trang web chứa nhóm (để vẽ menu, breadcrumb) */
  page: string;
  /** Ô dùng làm tên bài trong bảng và để sinh slug */
  titleKey: string;
  /** Có trang chi tiết trên web → slug là đường dẫn, khoá sau lần lưu đầu */
  detailPath?: string;
  fields: Field[];
};

const t = (key: string, label: string, max = 120, extra: Partial<Base> & { en?: boolean } = {}): Field => ({ key, label, kind: "text", max, en: true, ...extra });
const ta = (key: string, label: string, max = 600, extra: Partial<Base> = {}): Field => ({ key, label, kind: "textarea", max, en: true, ...extra });
const img = (key: string, label: string, required = false, hint?: string): Field => ({ key, label, kind: "image", required, ...(hint ? { hint } : {}) });
const pairs = (key = "facts", label = "Thông tin nhanh"): Field => ({
  key,
  label,
  kind: "list",
  max: 12,
  item: [
    { key: "label", label: "Nhãn", en: true, max: 60, width: "w-48" },
    { key: "value", label: "Nội dung", en: true, max: 120 },
  ],
});

const service = (id: string, name: string, one: string): Group => ({
  id,
  name,
  one,
  page: id,
  titleKey: "name",
  fields: [
    t("name", "Tên", 100, { required: true }),
    ta("desc", "Mô tả ngắn", 400),
    t("meta", "Dòng phụ (giá, sức chứa, giờ…)", 100),
    img("photo", "Ảnh", true),
    { key: "mapPlace", label: "Gắn với điểm trên bản đồ", kind: "text", max: 80, hint: "Mã (slug) của một điểm tham quan. Để trống nếu không gắn." },
  ],
});

export const PLACE_KINDS = [
  { value: "rung", label: "Rừng ngập mặn" },
  { value: "baiboi", label: "Bãi bồi" },
  { value: "baichim", label: "Bãi chim" },
  { value: "tuyen", label: "Tuyến đi bộ" },
];

export const AMENITY_ICONS = [
  { value: "parking", label: "Bãi đỗ xe" },
  { value: "wc", label: "Nhà vệ sinh" },
  { value: "binoculars", label: "Ống nhòm" },
  { value: "lifebuoy", label: "Phao cứu sinh" },
  { value: "firstaid", label: "Sơ cứu" },
  { value: "wifi", label: "Wi-Fi" },
];

export const GROUPS: Group[] = [
  {
    id: "tuyen-tham-quan",
    name: "Tuyến tham quan",
    one: "tuyến",
    page: "tuyen-tham-quan",
    titleKey: "title",
    detailPath: "/tuyen-tham-quan/",
    fields: [
      t("title", "Tên tuyến – phần chữ thường", 80, { required: true }),
      t("titleItalic", "Tên tuyến – phần chữ nghiêng", 80),
      ta("summary", "Tóm tắt", 500),
      t("duration", "Thời lượng", 40),
      t("transport", "Phương tiện", 60),
      t("season", "Mùa đẹp nhất", 60),
      img("photo", "Ảnh đại diện", true),
      img("detailPhoto", "Ảnh lớn ở trang chi tiết", false, "Để trống thì dùng ảnh đại diện."),
      {
        key: "schedule",
        label: "Lịch trình",
        kind: "list",
        max: 30,
        item: [
          { key: "time", label: "Giờ", max: 20, width: "w-24", placeholder: "07:30" },
          { key: "text", label: "Hoạt động", en: true, max: 200 },
        ],
      },
    ],
  },
  {
    id: "diem-tham-quan",
    name: "Điểm tham quan",
    one: "điểm",
    page: "diem-tham-quan",
    titleKey: "name",
    detailPath: "/diem-tham-quan/",
    fields: [
      t("name", "Tên điểm", 80, { required: true }),
      { key: "kind", label: "Loại điểm", kind: "select", options: PLACE_KINDS, required: true },
      ta("short", "Mô tả ngắn", 300),
      { key: "body", label: "Bài giới thiệu", kind: "rich", mode: "plain", max: 6000, en: true },
      img("photo", "Ảnh đại diện", true),
      img("detailPhoto", "Ảnh lớn ở trang chi tiết", false, "Để trống thì dùng ảnh đại diện."),
      pairs(),
      { key: "pin", label: "Vị trí trên bản đồ", kind: "pin", hint: "Bấm lên ảnh bản đồ để đặt ghim. Không đặt thì điểm không hiện trên bản đồ." },
    ],
  },
  service("luu-tru", "Cơ sở lưu trú", "cơ sở lưu trú"),
  service("an-uong", "Quán ăn", "quán ăn"),
  service("mua-sam", "Điểm mua sắm", "điểm mua sắm"),
  service("dua-don", "Dịch vụ đưa đón", "dịch vụ đưa đón"),
  {
    id: "tien-ich",
    name: "Tiện ích",
    one: "tiện ích",
    page: "tien-ich",
    titleKey: "title",
    fields: [t("title", "Tên", 80, { required: true }), ta("text", "Mô tả", 300), { key: "icon", label: "Biểu tượng", kind: "select", options: AMENITY_ICONS, required: true }, img("photo", "Ảnh", true)],
  },
  {
    id: "loai-chim",
    name: "Loài chim",
    one: "loài chim",
    page: "bao-ton",
    titleKey: "name",
    fields: [
      t("name", "Tên loài", 80, { required: true }),
      { key: "latin", label: "Tên khoa học", kind: "text", max: 80 },
      t("status", "Mức nguy cấp", 60),
      ta("text", "Giới thiệu", 800),
      img("photo", "Ảnh", true),
      pairs(),
    ],
  },
  {
    id: "bao-ton",
    name: "Hoạt động bảo tồn",
    one: "hoạt động",
    page: "bao-ton",
    titleKey: "title",
    fields: [t("title", "Tên hoạt động", 80, { required: true }), ta("text", "Mô tả", 500)],
  },
  {
    id: "tin-tuc",
    name: "Tin tức",
    one: "tin",
    page: "tin-tuc",
    titleKey: "title",
    detailPath: "/tin-tuc/",
    fields: [
      t("title", "Tiêu đề", 160, { required: true }),
      { key: "date", label: "Ngày đăng", kind: "date", required: true },
      { key: "time", label: "Giờ đăng", kind: "time" },
      t("tag", "Chuyên mục", 40),
      img("photo", "Ảnh bìa", true),
      ta("excerpt", "Đoạn tóm tắt", 400),
      { key: "body", label: "Nội dung bài", kind: "rich", mode: "article", max: 40000, en: true },
      { key: "video", label: "Video kèm bài", kind: "video" },
    ],
  },
];

/** Cài đặt chung: một bản ghi grp="cai-dat", slug="chung" */
export const SETTINGS: Field[] = [
  t("site.name", "Tên đơn vị", 100, { required: true }),
  ta("site.tagline", "Câu giới thiệu", 300),
  { key: "site.hotline", label: "Đường dây nóng", kind: "text", max: 30 },
  { key: "site.phone", label: "Điện thoại", kind: "text", max: 30 },
  { key: "site.zalo", label: "Zalo", kind: "text", max: 30 },
  { key: "site.email", label: "Email", kind: "text", max: 120 },
  { key: "site.website", label: "Website", kind: "text", max: 120 },
  t("site.address", "Địa chỉ", 200),
  t("site.hours", "Giờ mở cửa", 120),
  {
    key: "site.contacts",
    label: "Người phụ trách (hiện ở chân trang)",
    kind: "list",
    max: 10,
    item: [
      { key: "label", label: "Bộ phận", en: true, max: 60, width: "w-48" },
      { key: "name", label: "Tên", max: 60 },
      { key: "phone", label: "Điện thoại", max: 30, width: "w-40" },
    ],
  },
  { key: "site.apps.appStore", label: "Link tải app – App Store", kind: "text", max: 300 },
  { key: "site.apps.googlePlay", label: "Link tải app – Google Play", kind: "text", max: 300 },
  {
    key: "stats",
    label: "Bốn con số ở trang chủ",
    kind: "list",
    max: 6,
    item: [
      { key: "value", label: "Số", max: 20, width: "w-28" },
      { key: "unit", label: "Đơn vị", en: true, max: 20, width: "w-28" },
      { key: "label", label: "Chú thích", en: true, max: 120 },
    ],
  },
];

export const SETTINGS_GRP = "cai-dat";
export const SETTINGS_SLUG = "chung";
export const PAGE_GRP = "trang-web";

/** Ô của một trang (trang-web/<id>), chuyển từ khung pages-def của web */
export function pageFields(pageId: string): (Field & { section: string; def: unknown })[] {
  const def = PAGE_DEFS.find((p) => p.id === pageId);
  if (!def) return [];
  return def.fields.map((f) => {
    const b = { key: f.key, label: f.label, hint: f.hint, section: f.section };
    switch (f.kind) {
      case "text":
        return { ...b, kind: "text", max: f.max, en: true, def: f.def };
      case "textarea":
        return f.rich ? { ...b, kind: "rich", mode: "inline", max: f.max, en: true, def: f.def } : { ...b, kind: "textarea", max: f.max, en: true, def: f.def };
      case "image":
        return { ...b, kind: "image", def: f.def };
      case "images":
        return { ...b, kind: "images", max: f.max, def: f.def };
      case "video":
        return { ...b, kind: "video", def: null };
      case "cards":
        return { ...b, kind: "cards", max: f.max, def: f.def };
    }
  });
}

export const groupById = (id: string) => GROUPS.find((g) => g.id === id);
export const groupsOfPage = (pageId: string) => GROUPS.filter((g) => g.page === pageId);

export function getPath(o: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((v, k) => (v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined), o);
}

export function setPath<T extends Record<string, unknown>>(o: T, path: string, value: unknown): T {
  const keys = path.split(".");
  const out: Record<string, unknown> = { ...o };
  let cur = out;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      const next = cur[k] && typeof cur[k] === "object" ? { ...(cur[k] as Record<string, unknown>) } : {};
      cur[k] = next;
      cur = next;
    }
  });
  return out as T;
}

/** Slug từ tiếng Việt: bỏ dấu, đ → d, chữ thường, gạch nối */
export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Đường dẫn ảnh để xem trước: giống hàm src() của web */
export function photoUrl(p: Photo | null | undefined, w = 640, mediaBase = "") {
  if (!p?.id) return "";
  if (p.id.startsWith("/api/media/")) return mediaBase + p.id;
  if (p.id.startsWith("/")) return (process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000") + p.id;
  if (/^https?:\/\//.test(p.id)) return p.id;
  return `https://images.pexels.com/photos/${p.id}/pexels-photo-${p.id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
}
