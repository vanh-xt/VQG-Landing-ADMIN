-- Lượt xem thô, giữ 90 ngày. visitor = băm(IP + trình duyệt + ngày + muối), không lưu IP, không cookie
CREATE TABLE pageviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,             -- YYYY-MM-DD theo giờ Việt Nam
  at INTEGER NOT NULL,
  visitor TEXT NOT NULL,
  path TEXT NOT NULL,
  lang TEXT NOT NULL,
  ref TEXT NOT NULL,             -- tên miền nguồn vào, '' = gõ thẳng
  device TEXT NOT NULL           -- mobile | tablet | desktop
);
CREATE INDEX pageviews_day ON pageviews(day);

-- Gộp theo ngày (giữ mãi)
CREATE TABLE daily_stats (
  day TEXT NOT NULL,
  dim TEXT NOT NULL,             -- total | path | ref | device | lang
  key TEXT NOT NULL,
  views INTEGER NOT NULL,
  visitors INTEGER NOT NULL,
  PRIMARY KEY (day, dim, key)
);

CREATE TABLE salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
