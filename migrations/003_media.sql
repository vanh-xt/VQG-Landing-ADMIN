CREATE TABLE media (
  id TEXT PRIMARY KEY,           -- chuỗi ngẫu nhiên, cũng là tên file trong storage/
  file TEXT NOT NULL,
  mime TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  bytes INTEGER NOT NULL,
  alt TEXT NOT NULL,
  author TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
