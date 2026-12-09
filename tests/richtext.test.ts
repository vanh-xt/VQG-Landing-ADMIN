import { test } from "node:test";
import assert from "node:assert/strict";
import { fromDoc, toDoc, safeHref } from "../src/lib/richtext";

const round = (mode: "inline" | "plain" | "article", v: string | string[]) => fromDoc(mode, toDoc(mode, v));

test("inline: đậm, nghiêng, link, nhiều đoạn, tiếng Việt có dấu đi qua lại không đổi", () => {
  const s = "Mùa **cò mỏ thìa** về *bãi bồi* rất đẹp.\n\nXem [tuyến quan sát](/tuyen-tham-quan/mua-chim-di-cu/) hoặc [trang ngoài](https://vi.wikipedia.org/wiki/Cò).";
  assert.equal(round("inline", s), s);
});

test("plain: mảng đoạn văn đi qua lại không đổi, đoạn rỗng bị bỏ", () => {
  assert.deepEqual(round("plain", ["Đoạn một.", "", "Đoạn hai – có “ngoặc” và 50% phí."]), ["Đoạn một.", "Đoạn hai – có “ngoặc” và 50% phí."]);
});

test("article: tiêu đề, danh sách, trích dẫn, ảnh, đoạn có định dạng", () => {
  const a = ["## Mùa chim di cư", "Từ tháng **10** tới tháng *4*.", "- Mang ống nhòm", "- Đi giày cao cổ", "> Giữ khoảng cách với đàn chim.", "![Cò mỏ thìa trên bãi](/api/media/abc123def456)", "Đoạn cuối."];
  assert.deepEqual(round("article", a), a);
});

test("dấu * thường trong chữ không biến thành in nghiêng trên web", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Giá 5 * 3 * 2 nghìn" }] }] };
  const out = fromDoc("inline", doc) as string;
  assert.ok(!/\*.+\*/.test(out), out);
  assert.match(out, /5 ∗ 3 ∗ 2/);
});

test("link javascript: / data: bị bỏ, giữ chữ; link có ngoặc và dấu cách được mã hoá", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "JaVaScRiPt:alert(1)", "//evil.com"]) assert.equal(safeHref(bad), null, bad);
  const doc = (href: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "bấm", marks: [{ type: "link", attrs: { href } }] }] }] });
  assert.equal(fromDoc("inline", doc("javascript:alert(1)")), "bấm");
  assert.equal(fromDoc("inline", doc("https://vi.wikipedia.org/wiki/Cò_(chim) x")), "[bấm](https://vi.wikipedia.org/wiki/Cò_%28chim%29%20x)");
});

test("đậm + nghiêng cùng lúc: giữ đậm (web không hiện lồng nhau)", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "rất quan trọng", marks: [{ type: "bold" }, { type: "italic" }] }] }] };
  assert.equal(fromDoc("inline", doc), "**rất quan trọng**");
});

test("chế độ plain: định dạng bị bỏ, chỉ còn chữ", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Đậm", marks: [{ type: "bold" }] }, { type: "text", text: " thường" }] }] };
  assert.deepEqual(fromDoc("plain", doc), ["Đậm thường"]);
});

test("ảnh có src lạ bị bỏ", () => {
  const doc = { type: "doc", content: [{ type: "image", attrs: { src: "javascript:x", alt: "a" } }, { type: "paragraph", content: [{ type: "text", text: "x" }] }] };
  assert.deepEqual(fromDoc("article", doc), ["x"]);
});

test("giá trị rỗng / undefined không lỗi", () => {
  assert.equal(round("inline", ""), "");
  assert.deepEqual(fromDoc("article", toDoc("article", undefined)), []);
});

test("article: chữ > ảnh > chữ > video > chữ > YouTube đi qua lại không đổi", () => {
  const a = [
    "Mở đầu bài.",
    "![Đàn cò trên bãi](/api/media/abc123def456)",
    "Đoạn giữa.",
    "!video[Cò mỏ thìa kiếm ăn](/api/media/vid123vid456)",
    "Đoạn sau video.",
    "!video[Phim giới thiệu](https://www.youtube.com/watch?v=dQw4w9WgXcQ)",
    "!video[](/videos/hero-720.mp4)",
    "Kết bài.",
  ];
  assert.deepEqual(round("article", a), a);
});

test("video có link lạ bị bỏ; video không có trong chế độ inline/plain", () => {
  const doc = { type: "doc", content: [
    { type: "video", attrs: { src: "javascript:alert(1)", caption: "x" } },
    { type: "video", attrs: { src: "https://evil.example/a.exe", caption: "x" } },
    { type: "video", attrs: { src: "https://cdn.example.com/clip.mp4", caption: "ok" } },
  ] };
  assert.deepEqual(fromDoc("article", doc), ["!video[ok](https://cdn.example.com/clip.mp4)"]);
  assert.equal(fromDoc("inline", doc), "");
});

test("font: đoạn có font riêng, bên trong vẫn đậm / nghiêng / link được, đi qua lại không đổi", () => {
  const s = "Mở đầu {{f:lora|đoạn dùng Lora có **đậm** và [link](/ban-do/)}} rồi về font thường.\n\n{{f:dancing|Chúc bạn chuyến đi vui!}}";
  assert.equal(round("inline", s), s);
  const a = ["## {{f:playfair|Mùa chim}}", "- {{f:merriweather|Ống nhòm}}", "Đoạn {{f:serif|*nghiêng có chân*}}."];
  assert.deepEqual(round("article", a), a);
});

test("font: gộp chữ liền nhau cùng font; font lạ hoặc chế độ plain thì bỏ font, giữ chữ", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [
    { type: "text", text: "Một ", marks: [{ type: "font", attrs: { font: "lora" } }] },
    { type: "text", text: "hai", marks: [{ type: "font", attrs: { font: "lora" } }, { type: "bold" }] },
    { type: "text", text: " ba", marks: [{ type: "font", attrs: { font: "comic-sans" } }] },
  ] }] };
  assert.equal(fromDoc("inline", doc), "{{f:lora|Một **hai**}} ba");
  assert.deepEqual(fromDoc("plain", doc), ["Một hai ba"]);
  assert.equal(fromDoc("inline", toDoc("inline", "{{f:comic-sans|chữ}}")), "{{f:comic-sans|chữ}}".replace(/\{\{f:comic-sans\|(.*)\}\}/, "$1"));
});
