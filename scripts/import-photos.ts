/**
 * Nạp cả thư mục ảnh vào thư viện (bỏ qua file trùng tên đã nạp).
 *   npm run import:photos -- "<thư mục>" ["Mô tả chung"] ["Tác giả"]
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, basename } from "node:path";
import { saveUpload } from "../src/lib/media";
import { kvGet, kvSet } from "../src/lib/content";

const [dir, alt = "Vườn Quốc gia Xuân Thủy", author = "VQG Xuân Thủy"] = process.argv.slice(2);
if (!dir) {
  console.error('Cách dùng: npm run import:photos -- "<thư mục>" ["Mô tả chung"] ["Tác giả"]');
  process.exit(1);
}
const done = new Set(kvGet<string[]>("imported-files") ?? []);
async function main() {
let n = 0;
for (const f of readdirSync(dir).sort()) {
  const p = join(dir, f);
  if (!/\.(jpe?g|png|webp)$/i.test(f) || !statSync(p).isFile() || done.has(basename(p))) continue;
  try {
    await saveUpload(readFileSync(p), alt, author, null, 80 * 1024 * 1024);
    done.add(basename(p));
    n++;
    process.stdout.write(".");
  } catch (e) {
    console.warn(`\nBỏ qua ${f}: ${(e as Error).message}`);
  }
}
kvSet("imported-files", [...done]);
console.log(`\nĐã nạp ${n} ảnh. Vào Thư viện ảnh để sửa mô tả từng ảnh.`);
}
main();
