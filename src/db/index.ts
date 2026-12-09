/**
 * CSDL SQLite (node:sqlite có sẵn trong Node, không phải cài gì).
 * Sau này lên Cloudflare: cùng câu SQL chạy trên D1.
 * Đường dẫn: biến ADMIN_DB, mặc định .data/admin.db. Test đặt ADMIN_DB=":memory:" hoặc file tạm.
 */
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

type Db = DatabaseSync;
const g = globalThis as unknown as { __wadb?: { path: string; db: Db } };

export function migrate(db: Db, dir = resolve(process.cwd(), "migrations")) {
  db.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, at INTEGER NOT NULL)");
  const done = new Set((db.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((r) => r.name));
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    tx(db, () => {
      db.exec(readFileSync(join(dir, f), "utf8"));
      db.prepare("INSERT INTO _migrations (name, at) VALUES (?, ?)").run(f, Date.now());
    });
  }
}

export function db(): Db {
  const path = process.env.ADMIN_DB || resolve(process.cwd(), ".data/admin.db");
  if (g.__wadb && g.__wadb.path === path) return g.__wadb.db;
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const d = new DatabaseSync(path);
  d.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
  migrate(d);
  g.__wadb = { path, db: d };
  return d;
}

/** Đóng CSDL đang mở (test dùng để đổi sang CSDL mới) */
export function closeDb() {
  g.__wadb?.db.close();
  g.__wadb = undefined;
}

/** Chạy fn trong một transaction. Lồng nhau thì dùng chung transaction ngoài. */
export function tx<T>(d: Db, fn: () => T): T {
  if (d.isTransaction) return fn();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

// node:sqlite trả object không có prototype → chép sang object thường (Next mới chịu đưa xuống trình duyệt)
export const one = <T>(sql: string, ...p: SQLInputValue[]) => {
  const r = db().prepare(sql).get(...p);
  return (r ? { ...r } : undefined) as T | undefined;
};
export const all = <T>(sql: string, ...p: SQLInputValue[]) => db().prepare(sql).all(...p).map((r) => ({ ...r })) as T[];
export const run = (sql: string, ...p: SQLInputValue[]) => db().prepare(sql).run(...p);
