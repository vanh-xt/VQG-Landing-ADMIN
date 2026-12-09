-- Nội dung web: mỗi dòng là một bài của một nhóm (tuyến, điểm, tin…), một trang (trang-web) hoặc cài đặt chung (cai-dat)
CREATE TABLE content (
  grp TEXT NOT NULL,
  slug TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,          -- JSON bản tiếng Việt (đủ mọi ô)
  en TEXT NOT NULL DEFAULT '{}', -- JSON chữ tiếng Anh, cùng khuôn; ô trống thì web dùng tiếng Việt
  version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (grp, slug)
);

-- Lịch sử: mỗi lần lưu / ẩn / xoá / khôi phục giữ một bản chụp
CREATE TABLE revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grp TEXT NOT NULL,
  slug TEXT NOT NULL,
  version INTEGER NOT NULL,
  action TEXT NOT NULL,
  visible INTEGER NOT NULL,
  data TEXT NOT NULL,
  en TEXT NOT NULL,
  at INTEGER NOT NULL,
  by_user INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX revisions_item ON revisions(grp, slug, id);

-- Giá trị lẻ: từ điển tiếng Anh và danh mục ảnh lấy từ web lúc nạp
CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
