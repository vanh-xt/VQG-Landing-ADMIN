/**
 * Chép font của khung soạn thảo (danh sách FONTS trong src/lib/richtext.ts) sang admin và web khách:
 *   public/editor-fonts/*.woff2, src/app/editor-fonts.css (@font-face, chỉ bộ latin + tiếng Việt),
 *   và ở web thêm src/lib/editor-fonts.ts (khoá → font-family).
 * Font tự lưu trên web, không gọi Google Fonts. Trình duyệt chỉ tải file khi trang có chữ dùng font đó.
 *   npm run build:fonts   (chạy lại khi sửa danh sách FONTS)
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { FONTS } from "../src/lib/richtext";

const WEB = resolve("../vung-dat-ngap-nuoc-source");
const targets = [resolve("."), WEB];
const SUBSETS = ["latin", "vietnamese"];
const head = "/* TỰ SINH bởi webadmin/scripts/build-fonts.ts – đừng sửa tay. Font cho chữ soạn trong khung soạn thảo của web admin. */\n";

let css = head;
const files: string[] = [];
for (const f of FONTS) {
  for (const w of f.w) {
    for (const sub of SUBSETS) {
      const pkgDir = resolve("node_modules/@fontsource", f.pkg);
      const src = readFileSync(join(pkgDir, `${sub}-${w}.css`), "utf8");
      // giữ woff2, bỏ woff (mọi trình duyệt hiện nay đọc woff2)
      css += src.replace(/url\(\.\/files\/([^)]+\.woff2)\) format\('woff2'\)(, url\(\.\/files\/[^)]+\.woff\) format\('woff'\))?/g, (_m, file) => {
        files.push(join(pkgDir, "files", file));
        return `url(/editor-fonts/${file}) format('woff2')`;
      });
    }
  }
}

let bytes = 0;
for (const root of targets) {
  const out = join(root, "public/editor-fonts");
  if (existsSync(out)) rmSync(out, { recursive: true });
  mkdirSync(out, { recursive: true });
  for (const file of files) copyFileSync(file, join(out, file.split("/").pop()!));
  writeFileSync(join(root, "src/app/editor-fonts.css"), css);
  if (root === targets[0]) bytes = files.reduce((a, f) => a + statSync(f).size, 0);
}
writeFileSync(
  join(WEB, "src/lib/editor-fonts.ts"),
  `/* TỰ SINH bởi webadmin/scripts/build-fonts.ts – đừng sửa tay. Khoá font → font-family cho {{f:khoá|chữ}}. */\nexport const EDITOR_FONTS: Record<string, string> = ${JSON.stringify(Object.fromEntries(FONTS.map((f) => [f.key, f.family])), null, 2)};\n`,
);
console.log(`${FONTS.length} font, ${files.length} file woff2 (${(bytes / 1024).toFixed(0)} KB tổng, khách chỉ tải file của font trang đang dùng) → admin + web`);
