/**
 * Hợp đồng với web khách: chưa ai sửa gì thì web đọc từ admin phải ra y hệt dữ liệu dựng sẵn.
 * Dùng thẳng fromCms() / STATIC_CONTENT của web (tests/tsconfig.json trỏ @/ về src của web).
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, req } from "./helpers";
import { WEB_DATA } from "../scripts/web-data";
import { seedFromWeb } from "../src/lib/seed";
import { buildSite } from "../src/lib/site";
import { setVisible, listItems, deleteItem } from "../src/lib/content";
import { fromCms, STATIC_CONTENT } from "@/lib/content";
import { ENGLISH } from "@/data/english";
import type { CmsSite } from "@/lib/cms-types";
import * as SiteRoute from "../src/app/api/public/site/route";

const cms = () => {
  const vi = JSON.parse(JSON.stringify(buildSite("vi"))) as CmsSite;
  const en = JSON.parse(JSON.stringify(buildSite("en"))) as CmsSite;
  return fromCms(vi, en);
};

/** Bỏ khoá web không dùng tới (vd slug của loài chim) trước khi so */
function strip(c: ReturnType<typeof cms>) {
  const { EN: _e, source: _s, ...rest } = c;
  return JSON.parse(JSON.stringify({ ...rest, SPECIES: rest.SPECIES.map(({ slug: _x, ...s }: Record<string, unknown>) => s) }));
}

before(() => {
  freshDb();
  const r = seedFromWeb(WEB_DATA);
  assert.equal(r.skipped, false);
});

test("seed lần hai không nạp chồng", () => {
  assert.equal(seedFromWeb(WEB_DATA).skipped, true);
});

test("web đọc từ admin ra y hệt dữ liệu dựng sẵn (tiếng Việt)", () => {
  const { EN: _e, source: _s, ...st } = STATIC_CONTENT;
  assert.deepEqual(strip(cms()), JSON.parse(JSON.stringify(st)));
});

test("bản tiếng Anh: web tra ra đúng như english.ts cho mọi câu trong nội dung", () => {
  const { EN } = cms();
  // web tra: từ điển admin trước, rồi english.ts (components/Language.tsx)
  const lookup = (s: string) => EN[s] ?? ENGLISH.get(s);
  const texts = new Set<string>();
  const walk = (v: unknown) => (typeof v === "string" ? texts.add(v) : Array.isArray(v) ? v.forEach(walk) : v && typeof v === "object" ? Object.values(v).forEach(walk) : 0);
  walk(buildSite("vi"));
  const wrong = [...texts].filter((s) => ENGLISH.has(s) && lookup(s) !== ENGLISH.get(s));
  assert.deepEqual(wrong, []);
  assert.ok(Object.keys(EN).length > 50, "phải có bản dịch từ admin");
});

test("bài ẩn không lộ ra API, danh sách rỗng vẫn là []", () => {
  const first = listItems("tuyen-tham-quan")[0];
  setVisible("tuyen-tham-quan", first.slug, false, null);
  const site = buildSite("vi");
  assert.ok(!site.routes.some((r) => r.slug === first.slug));
  setVisible("tuyen-tham-quan", first.slug, true, null);
  for (const it of listItems("bao-ton")) deleteItem("bao-ton", it.slug, null);
  assert.deepEqual(buildSite("vi").conservation, []);
  assert.deepEqual(cms().CONSERVATION_WORK, []);
});

test("API trả JSON version 1, có CORS cho web, không cho địa chỉ lạ", async () => {
  const ok = await SiteRoute.GET(req("/api/public/site?lang=en", { headers: { origin: "http://localhost:3000" } }));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:3000");
  const body = (await ok.json()) as { version: number; lang: string };
  assert.equal(body.version, 1);
  assert.equal(body.lang, "en");
  const evil = await SiteRoute.GET(req("/api/public/site", { headers: { origin: "https://evil.example" } }));
  assert.equal(evil.headers.get("access-control-allow-origin"), null);
});
