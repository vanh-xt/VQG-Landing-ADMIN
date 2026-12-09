/**
 * Khung từng trang của web khách, chia theo MODULE (khối trên trang):
 *   Trang → module có sẵn (Đầu trang, Khối loài chim, Danh sách tuyến…) → bài trong danh sách → phần nhỏ của bài
 *   và ở mọi cấp đều "+ Thêm module": module tự thêm (tiêu đề + nội dung khối), lồng được nhiều cấp.
 * Mỗi trang là một bản ghi của nhóm "trang-web" (slug = mã trang), dữ liệu nằm trong data.page.
 *
 * Web khách chép NGUYÊN file này sang (vung-dat-ngap-nuoc-source/src/lib/pages-def.ts): sửa ở đây thì chép lại bên kia.
 * Vì vậy file KHÔNG import gì (web không có zod). Phần kiểm dữ liệu bằng zod nằm ở shared/page-schema.ts.
 *
 * Giá trị mặc định = đúng chữ / ảnh đang viết cứng trên web. Ô để trống thì web dùng mặc định, nên khi chưa ai sửa
 * gì, web giữ nguyên từng chữ. Ảnh mặc định ghi bằng TÊN ảnh trong src/data/photos.ts của web (vd "riverAerial").
 */
export const PAGE_GROUP = "trang-web";

export type PageFieldKind = "text" | "textarea" | "image" | "video" | "images" | "cards";
export type PageCard = { title: string; note: string; imageId: string };

/** legacy: tên ô cũ đã gộp vào ô này (dữ liệu cũ tự gộp khi đọc, xem upgradePage) */
type Base = { key: string; label: string; section: string; hint?: string; legacy?: string[] };
export type PageField =
  /** rich: soạn bằng khung kiểu Word – đoạn cách nhau một dòng trống, **đậm**, *nghiêng*, [chữ](link) */
  | (Base & { kind: "text" | "textarea"; max: number; def: string; rich?: true })
  | (Base & { kind: "image"; def: string })
  | (Base & { kind: "video" })
  | (Base & { kind: "images"; max: number; def: string[] })
  | (Base & { kind: "cards"; max: number; def: { title: string; note: string; image: string }[] });

/** Module có sẵn của trang. `group`: module này là danh sách bài của nhóm nội dung đó */
export type PageSection = { key: string; name: string; group?: string; note?: string; /** Chỉ là nhãn chữ, không có chỗ hiện module con */ fixed?: true };
export type PageDef = { id: string; name: string; path: string; sections: PageSection[]; fields: PageField[] };

/**
 * Module tự thêm. `parent`:
 *   ""          → module cấp 1 của trang (web hiện ở cuối trang)
 *   "<khối>"    → nằm dưới module có sẵn (web hiện ngay sau khối đó)
 *   "m:<id>"    → module con của module tự thêm khác
 *   "e:<slug>"  → nằm dưới một bài của danh sách (web hiện cuối trang chi tiết của bài, nếu bài có trang chi tiết)
 * `blocks` cùng kiểu khối nội dung của bài viết (shared/content.ts).
 */
export type PageModule = { id: string; parent: string; title: string; blocks: unknown[] };
export const MODULES_KEY = "modules";
/** Nhóm có trang chi tiết trên web – module gắn dưới bài của nhóm khác chưa có chỗ hiện */
export const DETAIL_GROUPS = ["tuyen-tham-quan", "diem-tham-quan"];

/* ---------- Khối dựng sẵn cho ô hay gặp ---------- */
const HEAD: PageSection = { key: "head", name: "Đầu trang" };
const bg = (def: string, label = "Ảnh nền"): PageField => ({ key: "bg", label, kind: "image", section: "head", def });
const title1 = (def: string, label = "Tiêu đề"): PageField => ({ key: "title1", label, kind: "text", section: "head", max: 80, def });
const title2 = (def: string): PageField => ({ key: "title2", label: "Tiêu đề – dòng 2 (chữ nghiêng)", kind: "text", section: "head", max: 80, def });
const lead = (def: string, hint?: string): PageField => ({ key: "lead", label: "Câu dẫn", kind: "textarea", section: "head", max: 300, def, ...(hint ? { hint } : {}) });
const txt = (key: string, label: string, section: string, def: string, max = 80): PageField => ({ key, label, kind: "text", section, max, def });

const service = (id: string, name: string, path: string, t: string, l: string, b: string, listName: string, extra: { sections?: PageSection[]; fields?: PageField[] } = {}): PageDef => ({
  id,
  name,
  path,
  sections: [HEAD, { key: "list", name: listName, group: id }, ...(extra.sections ?? [])],
  fields: [bg(b), title1(t), lead(l), ...(extra.fields ?? [])],
});

export const PAGE_DEFS: PageDef[] = [
  {
    id: "trang-chu",
    name: "Trang chủ",
    path: "/",
    sections: [
      HEAD,
      { key: "stats", name: "Khối số liệu", note: "Bốn con số lấy từ Cài đặt chung." },
      { key: "species", name: "Khối loài chim", note: "Các loài lấy từ Bảo tồn › Loài chim." },
      { key: "routes", name: "Khối tuyến tham quan", note: "Các tuyến lấy từ Tham quan › Tuyến tham quan." },
      { key: "news", name: "Khối tin tức", note: "Ba tin mới nhất lấy từ Tin tức." },
    ],
    fields: [
      bg("riverAerial", "Ảnh nền (ảnh chờ của video)"),
      {
        key: "video",
        label: "Video nền",
        kind: "video",
        section: "head",
        hint: "Để trống thì giữ video hiện tại. Nên dưới 20MB, định dạng MP4 (H.264). Chọn video thì phải chọn cả ảnh nền làm ảnh chờ.",
      },
      title1("Khám phá", "Tiêu đề – dòng 1"),
      { ...title2(""), hint: "Để trống thì dùng tên đơn vị trong Cài đặt chung." },
      lead("", "Để trống thì dùng câu giới thiệu trong Cài đặt chung."),
      txt("cta1", "Nút thứ nhất (tới Tuyến tham quan)", "head", "Khám phá điểm đến", 40),
      txt("cta2", "Nút thứ hai (tới Bản đồ)", "head", "Mở bản đồ", 40),
      txt("scroll", "Chữ gợi ý cuộn xuống", "head", "Cuộn", 20),
      txt("speciesEyebrow", "Dòng nhỏ phía trên", "species", "Hai vị khách mùa đông"),
      txt("speciesTitle", "Tiêu đề – phần đầu", "species", "Cò mỏ thìa"),
      txt("speciesTitleItalic", "Tiêu đề – phần nghiêng ở giữa", "species", "và", 40),
      txt("speciesTitle2", "Tiêu đề – phần cuối", "species", "choắt mỏ thìa"),
      txt("speciesLink", "Chữ liên kết", "species", "Tìm hiểu công tác bảo tồn", 60),
      txt("routesEyebrow", "Dòng nhỏ phía trên", "routes", "Hành trình gợi ý"),
      txt("routesTitle", "Tiêu đề", "routes", "Tuyến tham quan"),
      txt("routesLink", "Chữ liên kết", "routes", "Xem tất cả tuyến", 60),
      txt("newsEyebrow", "Dòng nhỏ phía trên", "news", "Tin tức"),
      txt("newsTitle", "Tiêu đề", "news", "Từ bãi bồi gửi về"),
      txt("newsLink", "Chữ liên kết", "news", "Đọc tất cả tin", 60),
    ],
  },
  {
    id: "gioi-thieu",
    name: "Giới thiệu",
    path: "/gioi-thieu/",
    sections: [
      HEAD,
      { key: "tabs", name: "Tên các thẻ", fixed: true },
      { key: "intro", name: "Thẻ Giới thiệu", note: "Các ô số liệu bên cạnh lấy từ Cài đặt chung." },
      { key: "articles", name: "Thẻ Bài viết", note: "Danh sách lấy từ Tin tức." },
      { key: "photos", name: "Thẻ Hình ảnh" },
      { key: "clips", name: "Thẻ Video" },
    ],
    fields: [
      bg("quietMangroveCreek"),
      title1("Giới thiệu"),
      title2("vùng đất ngập nước"),
      lead("Nơi sông gặp biển, phù sa bồi thành bãi, rừng ngập mặn giữ đất và hàng vạn cánh chim tìm về mỗi mùa đông."),
      txt("tab1", "Thẻ 1", "tabs", "Giới thiệu", 30),
      txt("tab2", "Thẻ 2", "tabs", "Bài viết", 30),
      txt("tab3", "Thẻ 3", "tabs", "Hình ảnh", 30),
      txt("tab4", "Thẻ 4", "tabs", "Video", 30),
      txt("readMore", "Chữ nút trên mỗi bài", "articles", "Đọc bài viết", 40),
      {
        key: "intro",
        label: "Nội dung giới thiệu",
        kind: "textarea",
        rich: true,
        section: "intro",
        max: 6000,
        legacy: ["intro1", "intro2", "intro3"],
        def: [
          "Vùng đất ngập nước nằm ở cửa sông Hồng, nơi phù sa bồi tụ qua hàng trăm năm thành những cồn bãi rộng lớn. Rừng ngập mặn phủ xanh ven biển, giữ đất, chắn sóng và nuôi dưỡng nguồn lợi thủy sản cho cộng đồng.",
          "Mỗi mùa đông, hàng vạn con chim nước từ phương Bắc bay về trú đông và kiếm ăn trên bãi bồi, trong đó có cò mỏ thìa và choắt mỏ thìa, hai loài đang bị đe dọa toàn cầu.",
          "Đơn vị quản lý vùng đất này với ba nhiệm vụ: bảo tồn đa dạng sinh học, phát triển du lịch sinh thái có trách nhiệm và đồng hành cùng sinh kế của người dân địa phương.",
        ].join("\n\n"),
      },
      {
        key: "gallery",
        label: "Bộ ảnh",
        kind: "images",
        section: "photos",
        max: 40,
        def: ["coastalBirds", "interlacedRoots", "mangrovePaddle", "mudflatDucks", "vungTauTwilightBoat", "spoonbillWetland", "deltaCanoes", "mangroveFishingCreek"],
      },
      {
        key: "videos",
        label: "Các video",
        kind: "cards",
        section: "clips",
        max: 12,
        hint: "Mỗi thẻ gồm tên video, thời lượng (vd 3:42) và ảnh đại diện.",
        def: [
          { title: "Một ngày trên bãi bồi", note: "3:42", image: "lowTideBirds" },
          { title: "Mùa cò mỏ thìa trở về", note: "5:10", image: "spoonbillWade" },
          { title: "Người giữ rừng ngập mặn", note: "7:25", image: "mangroveBoatJourney" },
        ],
      },
    ],
  },
  {
    id: "tuyen-tham-quan",
    name: "Tuyến tham quan",
    path: "/tuyen-tham-quan/",
    sections: [HEAD, { key: "list", name: "Danh sách tuyến", group: "tuyen-tham-quan" }, { key: "detail", name: "Trang chi tiết của mỗi tuyến", note: "Chữ dùng chung cho mọi trang chi tiết tuyến. Nội dung riêng từng tuyến sửa trong Danh sách tuyến." }],
    fields: [
      bg("aerialMangroveChannels"),
      title1("Tuyến tham quan"),
      lead("Mỗi tuyến đi theo một nhịp thủy triều khác nhau. Chọn một hành trình để xem lịch trình chi tiết."),
      txt("more", "Chữ nút trên mỗi tuyến", "list", "Xem lịch trình", 40),
      txt("back", "Liên kết quay lại", "detail", "Tuyến tham quan", 40),
      txt("ask", "Liên kết gửi yêu cầu", "detail", "Gửi yêu cầu tư vấn", 60),
      txt("others", "Tiêu đề khối tuyến khác", "detail", "Tuyến khác", 60),
    ],
  },
  {
    id: "diem-tham-quan",
    name: "Điểm tham quan",
    path: "/diem-tham-quan/",
    sections: [HEAD, { key: "list", name: "Danh sách điểm", group: "diem-tham-quan" }, { key: "kinds", name: "Tên các loại điểm", fixed: true, note: "Dùng ở danh sách điểm, trang chi tiết và bộ lọc bản đồ." }, { key: "detail", name: "Trang chi tiết của mỗi điểm", note: "Chữ dùng chung cho mọi trang chi tiết điểm. Nội dung riêng từng điểm sửa trong Danh sách điểm." }],
    fields: [
      bg("mangroveHabitat"),
      title1("Điểm tham quan"),
      lead("Từ chòi quan sát chim đến bãi bồi lúc triều rút, mỗi nơi có một giờ đẹp riêng."),
      txt("more", "Chữ nút trên mỗi điểm", "list", "Xem chi tiết", 40),
      txt("kindRung", "Loại: rừng", "kinds", "Rừng ngập mặn", 40),
      txt("kindBaiboi", "Loại: bãi bồi", "kinds", "Bãi bồi", 40),
      txt("kindBaichim", "Loại: bãi chim", "kinds", "Bãi chim", 40),
      txt("kindTuyen", "Loại: lối tham quan", "kinds", "Tuyến tham quan", 40),
      txt("back", "Liên kết quay lại", "detail", "Điểm tham quan", 40),
      txt("onMap", "Liên kết xem trên bản đồ", "detail", "Xem trên bản đồ", 60),
      txt("ask", "Liên kết gửi yêu cầu", "detail", "Gửi yêu cầu tư vấn", 60),
      txt("others", "Tiêu đề khối điểm khác", "detail", "Điểm khác", 60),
    ],
  },
  {
    id: "ban-do",
    name: "Khám phá (bản đồ)",
    path: "/ban-do/",
    sections: [{ key: "head", name: "Bản đồ", note: "Ghim lấy từ vị trí của từng điểm tham quan. Trang bản đồ chiếm trọn màn hình nên không thêm module." }],
    fields: [
      bg("coastAerial", "Ảnh bản đồ"),
      title1("Bản đồ khám phá"),
      txt("filter", "Tiêu đề khung lọc", "head", "Lọc điểm đến", 40),
      txt("all", "Khi đang hiện mọi nhóm", "head", "Tất cả điểm đến", 40),
      txt("none", "Khi chưa chọn nhóm nào", "head", "Chưa chọn nhóm nào", 40),
      txt("clear", "Nút bỏ chọn", "head", "Bỏ chọn", 20),
      txt("selectAll", "Nút chọn hết", "head", "Chọn hết", 20),
      txt("more", "Chữ nút trên khung thông tin", "head", "Xem chi tiết", 40),
    ],
  },
  service("luu-tru", "Lưu trú", "/luu-tru/", "Lưu trú", "Nghỉ lại trong làng, thức dậy cùng tiếng chim và mùi bùn biển.", "mangroveDusk", "Các cơ sở lưu trú"),
  service("an-uong", "Ăn uống", "/an-uong/", "Ăn uống", "Hải sản tươi từ bãi bồi, nấu theo cách của người làng biển.", "fisherman", "Các quán ăn"),
  service("mua-sam", "Mua sắm", "/mua-sam/", "Mua sắm", "Đặc sản và đồ thủ công làm bởi chính bà con trong vùng.", "mangroveRoots", "Các điểm mua sắm"),
  service("dua-don", "Đưa đón", "/dua-don/", "Dịch vụ đưa đón", "Phương tiện di chuyển an toàn, thuận tiện đến và trong khu vực ngập nước.", "mangroveTree", "Các dịch vụ đưa đón"),
  service("tien-ich", "Các tiện ích khác", "/tien-ich/", "Các tiện ích khác", "Những thứ cần có cho một chuyến đi thong thả.", "reflectedMangroveRoots", "Các tiện ích", {
    sections: [{ key: "foot", name: "Khung giờ mở cửa", note: "Giờ và đường dây nóng lấy từ Cài đặt chung." }],
    fields: [txt("hoursLabel", "Nhãn giờ mở cửa", "foot", "Giờ mở cửa", 40), txt("hotlineLabel", "Nhãn đường dây nóng", "foot", "Đường dây nóng", 40)],
  }),
  {
    id: "bao-ton",
    name: "Bảo tồn",
    path: "/bao-ton/",
    sections: [HEAD, { key: "species", name: "Loài chim", group: "loai-chim" }, { key: "work", name: "Hoạt động bảo tồn", group: "bao-ton" }],
    fields: [
      bg("spoonbillFlight"),
      title1("Bảo tồn"),
      title2("những đôi mỏ thìa"),
      lead("Bãi bồi cửa sông là trạm dừng chân của hai loài chim hiếm bậc nhất thế giới trên đường bay Đông Á – Úc châu."),
      txt("workEyebrow", "Dòng nhỏ phía trên", "work", "Việc chúng tôi làm"),
      txt("workTitle", "Tiêu đề", "work", "Giữ bãi bồi yên tĩnh"),
      txt("link1", "Liên kết thứ nhất (tới tuyến quan sát chim)", "work", "Đi tuyến quan sát chim", 60),
      txt("link2", "Liên kết thứ hai (tới Tin tức)", "work", "Đọc tin bảo tồn", 60),
    ],
  },
  {
    id: "tin-tuc",
    name: "Tin tức",
    path: "/tin-tuc/",
    sections: [HEAD, { key: "list", name: "Các tin", group: "tin-tuc" }],
    fields: [bg("danangDusk"), title1("Tin tức"), lead("Chuyện của chim, của rừng và của người giữ rừng."), txt("more", "Chữ nút trên mỗi tin", "list", "Đọc bài viết", 40)],
  },
  {
    id: "lien-he",
    name: "Liên hệ",
    path: "/lien-he/",
    sections: [HEAD, { key: "form", name: "Biểu mẫu" }, { key: "info", name: "Khung thông tin liên hệ", note: "Số điện thoại, email, địa chỉ, giờ làm việc lấy từ Cài đặt chung." }],
    fields: [
      bg("spoonbillSunset"),
      title1("Liên hệ"),
      title2("và đặt tư vấn"),
      lead("Để lại tên và số điện thoại, bộ phận đón khách sẽ gọi lại trong giờ làm việc."),
      txt("submit", "Chữ nút gửi", "form", "Gửi yêu cầu", 40),
      txt("doneTitle", "Tiêu đề khi gửi xong", "form", "Đã nhận yêu cầu"),
      { key: "doneText", label: "Lời cảm ơn khi gửi xong", kind: "textarea", section: "form", max: 300, def: "Cảm ơn bạn. Chúng tôi sẽ gọi lại để tư vấn trong thời gian sớm nhất." },
      txt("sendAgain", "Nút gửi lại", "form", "Gửi yêu cầu khác", 40),
      txt("sending", "Chữ khi đang gửi", "form", "Đang gửi…", 40),
      txt("fName", "Nhãn ô họ tên", "form", "Họ và tên *", 40),
      txt("fNameHint", "Gợi ý ô họ tên", "form", "Nguyễn Văn A", 60),
      txt("fPhone", "Nhãn ô điện thoại", "form", "Số điện thoại *", 40),
      txt("fPeople", "Nhãn ô số người", "form", "Số người", 40),
      txt("fDate", "Nhãn ô ngày dự kiến", "form", "Ngày dự kiến", 40),
      txt("fKind", "Nhãn ô loại yêu cầu", "form", "Loại yêu cầu", 40),
      txt("kTour", "Loại: tham quan", "form", "Tham quan / đặt tour", 40),
      txt("kLuuTru", "Loại: lưu trú", "form", "Lưu trú", 40),
      txt("kAnUong", "Loại: ăn uống", "form", "Ăn uống", 40),
      txt("kDuaDon", "Loại: đưa đón", "form", "Đưa đón", 40),
      txt("kKhac", "Loại: khác", "form", "Khác", 40),
      txt("fError", "Câu báo khi gửi lỗi", "form", "Không gửi được. Vui lòng thử lại hoặc gọi đường dây nóng.", 160),
      txt("fTopic", "Nhãn ô quan tâm", "form", "Quan tâm tới", 40),
      txt("fTopicHint", "Gợi ý ô quan tâm", "form", "Tuyến, điểm đến hoặc dịch vụ", 80),
      txt("fMessage", "Nhãn ô lời nhắn", "form", "Lời nhắn", 40),
      txt("fMessageHint", "Gợi ý ô lời nhắn", "form", "Yêu cầu thêm về thuyền, bữa ăn, hướng dẫn viên…", 120),
      txt("lPhone", "Nhãn điện thoại", "info", "Điện thoại", 40),
      txt("lZalo", "Nhãn Zalo", "info", "Zalo", 40),
      txt("lEmail", "Nhãn email", "info", "Email", 40),
      txt("lWebsite", "Nhãn website", "info", "Website", 40),
      txt("lAddress", "Nhãn địa chỉ", "info", "Địa chỉ", 40),
      txt("hoursLabel", "Nhãn giờ làm việc", "info", "Giờ làm việc:", 40),
    ],
  },
];

export const PAGE_IDS = PAGE_DEFS.map((p) => p.id);
export const pageDef = (id: string) => PAGE_DEFS.find((p) => p.id === id);

/**
 * Dữ liệu trang lưu theo khung cũ (vd 3 ô "Đoạn 1/2/3" của Giới thiệu) → gộp vào ô mới.
 * Ô cũ nào trống thì lấy đúng đoạn mặc định tương ứng, để web hiện y như trước khi gộp.
 * Dùng cho cả bản tiếng Việt lẫn tiếng Anh (bản Anh: ô cũ trống thì bỏ qua, không lấy mặc định Việt).
 */
export function upgradePage<T extends Record<string, unknown> | undefined>(def: PageDef | undefined, v: T, lang: "vi" | "en" = "vi"): T {
  if (!def || !v) return v;
  let out = v as Record<string, unknown>;
  for (const f of def.fields) {
    if (!f.legacy || !f.legacy.some((k) => k in out)) continue;
    out = { ...out };
    const filled = f.legacy.map((k) => (typeof out[k] === "string" ? (out[k] as string).trim() : ""));
    if (!(typeof out[f.key] === "string" && (out[f.key] as string).trim()) && filled.some(Boolean)) {
      const defs = "def" in f && typeof f.def === "string" ? f.def.split(/\n\s*\n/) : [];
      out[f.key] = filled.map((t, i) => t || (lang === "vi" ? (defs[i] ?? "") : "")).filter(Boolean).join("\n\n");
    }
    for (const k of f.legacy) delete out[k];
  }
  return out as T;
}

/** Trang không nhận module tự thêm (bản đồ chiếm trọn màn hình) */
export const NO_MODULE_PAGES = ["ban-do"];

/** Trang chứa danh sách của một nhóm nội dung, kèm module danh sách đó */
export function pageOfGroup(groupId: string): { page: PageDef; section: PageSection } | null {
  for (const page of PAGE_DEFS) {
    const section = page.sections.find((s) => s.group === groupId);
    if (section) return { page, section };
  }
  return null;
}

/** Ô chứa id tài nguyên (ảnh / video) – cùng một tên ô luôn cùng một kiểu ở mọi trang */
const MEDIA_KINDS = new Set<PageFieldKind>(["image", "video", "images", "cards"]);

/** Tên ô chứa tài nguyên, gom từ mọi trang (test kiểm cùng tên ô thì cùng kiểu) */
export const MEDIA_KEYS = new Set(PAGE_DEFS.flatMap((p) => p.fields.filter((f) => MEDIA_KINDS.has(f.kind)).map((f) => f.key)));

/** Id tài nguyên trong một dãy khối nội dung */
export function blockMediaIds(blocks: unknown): string[] {
  const ids: string[] = [];
  if (!Array.isArray(blocks)) return ids;
  for (const b of blocks as { mediaId?: unknown; mediaIds?: unknown }[]) {
    if (typeof b?.mediaId === "string" && b.mediaId) ids.push(b.mediaId);
    if (Array.isArray(b?.mediaIds)) for (const m of b.mediaIds) if (typeof m === "string" && m) ids.push(m);
  }
  return ids;
}

/** Mọi id tài nguyên một trang đang dùng, kể cả trong module tự thêm (không cần biết mã trang) */
export function pageMediaIds(v: Record<string, unknown> | undefined): string[] {
  if (!v) return [];
  const ids: string[] = [];
  for (const k of MEDIA_KEYS) {
    const x = v[k];
    if (typeof x === "string" && x) ids.push(x);
    if (Array.isArray(x)) for (const i of x) typeof i === "string" ? i && ids.push(i) : (i as PageCard)?.imageId && ids.push((i as PageCard).imageId);
  }
  const mods = v[MODULES_KEY];
  if (Array.isArray(mods)) for (const m of mods as PageModule[]) ids.push(...blockMediaIds(m?.blocks));
  return ids;
}

/** Module tự thêm nằm ngay dưới một nút, giữ thứ tự đã lưu */
export const childModules = (mods: PageModule[] | undefined, parent: string) => (mods ?? []).filter((m) => m.parent === parent);

/* ---------- Cây trang (đúng thứ tự menu web) ---------- */
export type TreeNode = {
  /** Đoạn đường dẫn trong admin: /admin/trang-web/<id cha>/<id> */
  id: string;
  name: string;
  /** Trang (bản ghi "trang-web") của nút này */
  page?: string;
  settings?: true;
  children?: TreeNode[];
};

export const PAGE_TREE: TreeNode[] = [
  { id: "trang-chu", name: "Trang chủ", page: "trang-chu" },
  {
    id: "tham-quan",
    name: "Tham quan",
    children: [
      { id: "gioi-thieu", name: "Giới thiệu", page: "gioi-thieu" },
      { id: "tuyen-tham-quan", name: "Tuyến tham quan", page: "tuyen-tham-quan" },
      { id: "diem-tham-quan", name: "Điểm tham quan", page: "diem-tham-quan" },
    ],
  },
  { id: "ban-do", name: "Khám phá (bản đồ)", page: "ban-do" },
  {
    id: "dich-vu",
    name: "Dịch vụ",
    children: [
      { id: "luu-tru", name: "Lưu trú", page: "luu-tru" },
      { id: "an-uong", name: "Ăn uống", page: "an-uong" },
      { id: "mua-sam", name: "Mua sắm", page: "mua-sam" },
      { id: "dua-don", name: "Đưa đón", page: "dua-don" },
      { id: "tien-ich", name: "Các tiện ích khác", page: "tien-ich" },
    ],
  },
  { id: "bao-ton", name: "Bảo tồn", page: "bao-ton" },
  { id: "tin-tuc", name: "Tin tức", page: "tin-tuc" },
  { id: "lien-he", name: "Liên hệ", page: "lien-he" },
  { id: "cai-dat", name: "Cài đặt chung", settings: true },
];

/** Tìm nút theo đường dẫn (mảng id), trả kèm chuỗi nút cha để vẽ breadcrumb */
export function findNode(path: string[]): TreeNode[] | null {
  const trail: TreeNode[] = [];
  let level = PAGE_TREE;
  for (const seg of path) {
    const n = level.find((x) => x.id === seg);
    if (!n) return null;
    trail.push(n);
    level = n.children ?? [];
  }
  return trail.length ? trail : null;
}

/** Đường dẫn admin của nút trang, vd "dich-vu/luu-tru" */
export function nodePathOfPage(pageId: string): string | null {
  const walk = (ns: TreeNode[], pre: string[]): string | null => {
    for (const n of ns) {
      const p = [...pre, n.id];
      if (n.page === pageId) return p.join("/");
      const r = walk(n.children ?? [], p);
      if (r) return r;
    }
    return null;
  };
  return walk(PAGE_TREE, []);
}
