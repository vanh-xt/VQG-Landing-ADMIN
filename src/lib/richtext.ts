/**
 * Chuyển qua lại giữa văn bản Tiptap (ProseMirror JSON) và dạng chữ gọn web khách hiểu
 * (web: components/Modules.tsx – Inline, và ArticleBody của trang tin):
 *   **đậm**   *nghiêng*   [chữ](https://… hoặc /đường-dẫn)   {{f:lora|chữ font riêng, bên trong vẫn **đậm** được}}
 *   inline : một chuỗi, các đoạn cách nhau một dòng trống
 *   plain  : mảng đoạn văn, không định dạng
 *   article: mảng khối – đoạn, "## tiêu đề", "- mục danh sách", "> trích dẫn", "![mô tả](ảnh)",
 *            "!video[chú thích](video)" – file .mp4/.webm (thư viện hoặc https) hoặc link YouTube
 * File này không import gì để chạy được cả ở trình duyệt lẫn máy chủ.
 */
export type Mode = "inline" | "plain" | "article";
type Mark = { type: string; attrs?: Record<string, unknown> };
export type PMNode = { type: string; text?: string; marks?: Mark[]; attrs?: Record<string, unknown>; content?: PMNode[] };

/** Chỉ nhận link http(s) hoặc đường dẫn trong web (bắt đầu bằng một dấu /) – giống regex của web */
export function safeHref(h: unknown): string | null {
  if (typeof h !== "string") return null;
  const s = h.trim();
  // chỉ mã hoá ký tự làm vỡ cú pháp [chữ](link): khoảng trắng và ngoặc; chữ có dấu giữ nguyên cho dễ đọc
  const enc = (x: string) => x.replace(/\s/g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");
  if (/^https?:\/\/[^\s/]/i.test(s)) return enc(s);
  if (s.startsWith("/") && !s.startsWith("//")) return enc(s);
  return null;
}
const decodeSafe = (s: string) => {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
};

/** Ảnh trong bài: ảnh thư viện (/api/media/…), ảnh web (/…) hoặc https */
export function safeSrc(s: unknown): string | null {
  if (typeof s !== "string") return null;
  return /^https:\/\/[^\s)]+$/.test(s) || /^\/[^\s)/][^\s)]*$/.test(s) ? s : null;
}

const YT = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&#][^\s)]*)?$/;
/** Mã video YouTube (11 ký tự) nếu là link YouTube */
export const youtubeId = (s: string) => s.match(YT)?.[1] ?? null;

/** Video trong bài: thư viện (/api/media/…), file trong web (/videos/….mp4), https …mp4/webm, hoặc YouTube */
export function safeVideo(s: unknown): string | null {
  if (typeof s !== "string") return null;
  if (youtubeId(s)) return s;
  if (/^\/api\/media\/[\w-]+$/.test(s)) return s;
  if (/^(\/[^\s)/][^\s)]*|https:\/\/[^\s)]+)\.(mp4|webm|m4v)(\?[^\s)]*)?$/i.test(s)) return s;
  return null;
}

/**
 * Font chọn được trong khung soạn thảo – chỉ font có đủ bộ chữ tiếng Việt (đã kiểm từng gói @fontsource).
 * `pkg`: gói @fontsource để scripts/build-fonts.mjs chép file font sang admin và web; `w`: độ đậm có sẵn.
 * Web khách dùng đúng danh sách này (chép sang src/lib/editor-fonts.ts bằng build-fonts).
 */
export const FONTS = [
  // Không chân
  { key: "roboto", label: "Roboto", group: "Không chân", family: "Roboto, sans-serif", pkg: "roboto", w: [400, 700] },
  { key: "open-sans", label: "Open Sans", group: "Không chân", family: '"Open Sans", sans-serif', pkg: "open-sans", w: [400, 700] },
  { key: "montserrat", label: "Montserrat", group: "Không chân", family: "Montserrat, sans-serif", pkg: "montserrat", w: [400, 700] },
  { key: "inter", label: "Inter", group: "Không chân", family: "Inter, sans-serif", pkg: "inter", w: [400, 700] },
  { key: "nunito", label: "Nunito", group: "Không chân", family: "Nunito, sans-serif", pkg: "nunito", w: [400, 700] },
  { key: "noto-sans", label: "Noto Sans", group: "Không chân", family: '"Noto Sans", sans-serif', pkg: "noto-sans", w: [400, 700] },
  { key: "quicksand", label: "Quicksand", group: "Không chân", family: "Quicksand, sans-serif", pkg: "quicksand", w: [400, 700] },
  { key: "lexend", label: "Lexend", group: "Không chân", family: "Lexend, sans-serif", pkg: "lexend", w: [400, 700] },
  // Có chân
  { key: "serif", label: "Cormorant (font tiêu đề của web)", group: "Có chân", family: '"Cormorant Garamond", Georgia, serif', pkg: "cormorant-garamond", w: [400, 700] },
  { key: "lora", label: "Lora", group: "Có chân", family: "Lora, Georgia, serif", pkg: "lora", w: [400, 700] },
  { key: "merriweather", label: "Merriweather", group: "Có chân", family: "Merriweather, Georgia, serif", pkg: "merriweather", w: [400, 700] },
  { key: "noto-serif", label: "Noto Serif", group: "Có chân", family: '"Noto Serif", Georgia, serif', pkg: "noto-serif", w: [400, 700] },
  { key: "eb-garamond", label: "EB Garamond", group: "Có chân", family: '"EB Garamond", Georgia, serif', pkg: "eb-garamond", w: [400, 700] },
  { key: "source-serif", label: "Source Serif", group: "Có chân", family: '"Source Serif 4", Georgia, serif', pkg: "source-serif-4", w: [400, 700] },
  { key: "roboto-slab", label: "Roboto Slab", group: "Có chân", family: '"Roboto Slab", Georgia, serif', pkg: "roboto-slab", w: [400, 700] },
  // Tiêu đề
  { key: "playfair", label: "Playfair Display", group: "Tiêu đề", family: '"Playfair Display", Georgia, serif', pkg: "playfair-display", w: [400, 700] },
  { key: "oswald", label: "Oswald", group: "Tiêu đề", family: "Oswald, sans-serif", pkg: "oswald", w: [400, 700] },
  { key: "josefin", label: "Josefin Sans", group: "Tiêu đề", family: '"Josefin Sans", sans-serif', pkg: "josefin-sans", w: [400, 700] },
  // Viết tay
  { key: "dancing", label: "Dancing Script", group: "Viết tay", family: '"Dancing Script", cursive', pkg: "dancing-script", w: [400, 700] },
  { key: "pacifico", label: "Pacifico", group: "Viết tay", family: "Pacifico, cursive", pkg: "pacifico", w: [400] },
  { key: "patrick-hand", label: "Patrick Hand", group: "Viết tay", family: '"Patrick Hand", cursive', pkg: "patrick-hand", w: [400] },
] as const;
export type FontKey = (typeof FONTS)[number]["key"];
export const isFont = (k: unknown): k is FontKey => FONTS.some((f) => f.key === k);
const FONT_RE = /\{\{f:([a-z-]+)\|(.+?)\}\}/g;

/* ---------- chữ gọn → Tiptap ---------- */
const INLINE_RE = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g;

function parseInline(text: string, marks: boolean): PMNode[] {
  if (!text) return [];
  if (!marks) return [{ type: "text", text: text.replace(FONT_RE, "$2") }];
  // tách đoạn font trước, phần trong font vẫn có đậm / nghiêng / link
  const out: PMNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  FONT_RE.lastIndex = 0;
  const re = new RegExp(FONT_RE.source, "g");
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(...parseMarks(text.slice(last, m.index)));
    const inner = parseMarks(m[2]);
    const key = m[1];
    out.push(...(isFont(key) ? inner.map((n) => ({ ...n, marks: [...(n.marks ?? []), { type: "font", attrs: { font: key } }] })) : inner));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(...parseMarks(text.slice(last)));
  return out;
}

function parseMarks(text: string): PMNode[] {
  if (!text) return [];
  const out: PMNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  INLINE_RE.lastIndex = 0;
  while ((m = INLINE_RE.exec(text))) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[1]) out.push({ type: "text", text: m[1], marks: [{ type: "bold" }] });
    else if (m[2]) out.push({ type: "text", text: m[2], marks: [{ type: "italic" }] });
    else out.push({ type: "text", text: m[3], marks: [{ type: "link", attrs: { href: decodeSafe(m[4]) } }] });
    last = INLINE_RE.lastIndex;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

const para = (text: string, marks = true): PMNode => {
  const c = parseInline(text, marks);
  return c.length ? { type: "paragraph", content: c } : { type: "paragraph" };
};

export function toDoc(mode: Mode, value: string | string[] | undefined | null): PMNode {
  const blocks = Array.isArray(value) ? value : typeof value === "string" ? value.split(/\n{2,}/) : [];
  const content: PMNode[] = [];
  if (mode !== "article") {
    for (const b of blocks) if (b.trim()) content.push(para(b.trim(), mode === "inline"));
  } else {
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i].trim();
      if (!b) continue;
      if (b.startsWith("## ")) content.push({ type: "heading", attrs: { level: 2 }, content: parseInline(b.slice(3), true) });
      else if (b.startsWith("- ")) {
        const items: PMNode[] = [];
        while (i < blocks.length && blocks[i].trim().startsWith("- ")) items.push({ type: "listItem", content: [para(blocks[i++].trim().slice(2))] });
        i--;
        content.push({ type: "bulletList", content: items });
      } else if (b.startsWith("> ")) content.push({ type: "blockquote", content: [para(b.slice(2))] });
      else {
        const vid = b.match(/^!video\[([^\]]*)\]\(([^\s)]+)\)$/);
        if (vid && safeVideo(vid[2])) {
          content.push({ type: "video", attrs: { src: vid[2], caption: vid[1] } });
          continue;
        }
        const img = b.match(/^!\[([^\]]*)\]\(([^\s)]+)\)$/);
        if (img && safeSrc(img[2])) content.push({ type: "image", attrs: { src: img[2], alt: img[1] } });
        else content.push(para(b));
      }
    }
  }
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

/* ---------- Tiptap → chữ gọn ---------- */
// Dấu * thường trong chữ sẽ bị web hiểu là in nghiêng → đổi sang ∗ (trông y hệt)
const plainText = (s: string) => s.replace(/\*/g, "∗").replace(/\{\{/g, "{ {").replace(/\s+/g, " ");

function inlineOf(nodes: PMNode[] | undefined, marks: boolean): string {
  if (!marks) return marksOf(nodes, false);
  // gom các đoạn chữ liền nhau cùng font thành một {{f:…|…}}
  const fontOf = (n: PMNode) => {
    const k = n.marks?.find((m) => m.type === "font")?.attrs?.font;
    return isFont(k) ? k : "";
  };
  let out = "";
  const list = nodes ?? [];
  for (let i = 0; i < list.length; ) {
    const f = fontOf(list[i]);
    let j = i;
    while (j < list.length && fontOf(list[j]) === f) j++;
    const inner = marksOf(list.slice(i, j), true, false);
    if (f && inner.trim()) {
      const [, lead, core, trail] = inner.match(/^(\s*)(.*?)(\s*)$/s)!;
      out += `${lead}{{f:${f}|${core}}}${trail}`;
    } else out += inner;
    i = j;
  }
  return out.replace(/\*\*\*\*/g, "").trim();
}

function marksOf(nodes: PMNode[] | undefined, marks: boolean, trim = true): string {
  let out = "";
  for (const n of nodes ?? []) {
    if (n.type === "hardBreak") {
      out += " ";
      continue;
    }
    if (n.type !== "text" || !n.text) continue;
    const t = plainText(n.text);
    if (!marks || !t.trim()) {
      out += t;
      continue;
    }
    // web không hiện định dạng lồng nhau: ưu tiên link > đậm > nghiêng; khoảng trắng đầu/cuối để ngoài dấu
    const [, lead, core, trail] = t.match(/^(\s*)(.*?)(\s*)$/s)!;
    const has = (type: string) => n.marks?.find((m) => m.type === type);
    const link = has("link");
    const href = link ? safeHref(link.attrs?.href) : null;
    if (href) out += `${lead}[${core.replace(/[[\]]/g, "")}](${href})${trail}`;
    else if (has("bold")) out += `${lead}**${core}**${trail}`;
    else if (has("italic")) out += `${lead}*${core}*${trail}`;
    else out += t;
  }
  // ghép hai đoạn đậm liền nhau "**a****b**" → "**ab**"
  out = out.replace(/\*\*\*\*/g, "");
  return trim ? out.trim() : out;
}

export function fromDoc(mode: Mode, doc: PMNode): string | string[] {
  const blocks: string[] = [];
  const marks = mode !== "plain";
  for (const n of doc.content ?? []) {
    switch (n.type) {
      case "paragraph":
        blocks.push(inlineOf(n.content, marks));
        break;
      case "heading":
        blocks.push(mode === "article" ? `## ${inlineOf(n.content, true)}` : inlineOf(n.content, marks));
        break;
      case "bulletList":
      case "orderedList":
        for (const li of n.content ?? []) {
          const t = (li.content ?? []).map((p) => inlineOf(p.content, marks)).filter(Boolean).join(" ");
          if (t) blocks.push(mode === "article" ? `- ${t}` : t);
        }
        break;
      case "blockquote": {
        const t = (n.content ?? []).map((p) => inlineOf(p.content, marks)).filter(Boolean).join(" ");
        if (t) blocks.push(mode === "article" ? `> ${t}` : t);
        break;
      }
      case "video": {
        const src = safeVideo(n.attrs?.src);
        if (mode === "article" && src) blocks.push(`!video[${String(n.attrs?.caption ?? "").replace(/[[\]\n]/g, " ").trim()}](${src})`);
        break;
      }
      case "image": {
        const src = safeSrc(n.attrs?.src);
        if (mode === "article" && src) blocks.push(`![${String(n.attrs?.alt ?? "").replace(/[[\]]/g, "")}](${src})`);
        break;
      }
    }
  }
  const clean = blocks.map((b) => b.trim()).filter((b) => b && b !== "##" && b !== "-" && b !== ">");
  return mode === "inline" ? clean.join("\n\n") : clean;
}

export const textLength = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join("") : v ?? "").length;
