// Sao lưu CSDL + ảnh ra backups/<ngày-giờ>/ (chạy được cả khi admin đang chạy: dùng VACUUM INTO, không chép file đang ghi dở).
//   npm run backup
import { DatabaseSync } from "node:sqlite";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const dbPath = resolve(process.env.ADMIN_DB || ".data/admin.db");
const storage = resolve(process.env.STORAGE_DIR || "storage");
const stamp = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 16).replace(/[:T]/g, "-");
const out = resolve("backups", stamp);
mkdirSync(out, { recursive: true });
const db = new DatabaseSync(dbPath, { readOnly: true });
db.exec(`VACUUM INTO '${join(out, "admin.db").replace(/'/g, "''")}'`);
db.close();
if (existsSync(storage)) cpSync(storage, join(out, "storage"), { recursive: true });
console.log(`Đã sao lưu vào ${out}\nKhôi phục: tắt admin, chép admin.db vào .data/ và thư mục storage/ vào chỗ cũ.`);
