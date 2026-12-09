-- Khách gom theo số điện thoại đã chuẩn hoá
CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL
);

CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  kind TEXT NOT NULL,            -- tour | luu-tru | dua-don | an-uong | khac
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'received', 'processing', 'done', 'cancelled')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  people INTEGER,
  visit_date TEXT,
  topic TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'vi',
  source_page TEXT NOT NULL DEFAULT '',
  assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  fingerprint TEXT NOT NULL,     -- chống gửi trùng
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX tickets_status ON tickets(status, created_at);
CREATE INDEX tickets_customer ON tickets(customer_id, created_at);
CREATE INDEX tickets_ip ON tickets(ip_hash, created_at);
CREATE INDEX tickets_fp ON tickets(fingerprint, created_at);

-- Dòng thời gian của đơn: chỉ thêm, không sửa / xoá
CREATE TABLE ticket_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  type TEXT NOT NULL,            -- created | status | assign | note
  from_value TEXT,
  to_value TEXT,
  note TEXT NOT NULL DEFAULT '',
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  at INTEGER NOT NULL
);
CREATE INDEX ticket_events_t ON ticket_events(ticket_id, id);
CREATE TRIGGER ticket_events_no_update BEFORE UPDATE ON ticket_events BEGIN SELECT RAISE(ABORT, 'Dòng thời gian không được sửa'); END;
CREATE TRIGGER ticket_events_no_delete BEFORE DELETE ON ticket_events BEGIN SELECT RAISE(ABORT, 'Dòng thời gian không được xoá'); END;
