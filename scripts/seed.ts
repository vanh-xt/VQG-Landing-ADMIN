/**
 * Nạp nội dung từ code web khách vào CSDL quản trị.
 *   npm run seed            – chỉ nạp khi CSDL chưa có nội dung
 *   npm run seed -- --force – XOÁ nội dung + lịch sử đang có rồi nạp lại
 */
import { seedFromWeb } from "../src/lib/seed";
import { WEB_DATA } from "./web-data";

const r = seedFromWeb(WEB_DATA, { force: process.argv.includes("--force") });
console.log(r.skipped ? `CSDL đã có ${r.count} bài, bỏ qua. Muốn nạp lại từ đầu: npm run seed -- --force` : `Đã nạp ${r.count} bản ghi từ web.`);
