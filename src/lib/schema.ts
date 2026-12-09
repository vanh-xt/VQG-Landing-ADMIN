/** Kiểm dữ liệu bài theo khung trong shared/groups.ts */
import { z } from "zod";
import type { Field } from "../shared/groups";

const SAFE_URL = /^(https?:\/\/|\/)/;
const photo = z.object({
  id: z.string().min(1).max(500).refine((s) => /^\d+$/.test(s) || SAFE_URL.test(s), "Ảnh không hợp lệ"),
  alt: z.string().max(300),
  author: z.string().max(120),
  source: z.string().max(500).regex(/^https?:\/\//).optional(),
});
const video = z.object({ url: z.string().min(1).max(500).regex(SAFE_URL, "Đường dẫn video không hợp lệ"), mime: z.string().max(40), caption: z.string().max(300).optional() });

const msg = (label: string, max: number) => `«${label}» dài quá ${max} ký tự`;
const str = (f: { label: string }, max: number) => z.string().max(max, msg(f.label, max));

function fieldSchema(f: Field, en: boolean): z.ZodType | null {
  if (en) {
    switch (f.kind) {
      case "text":
      case "textarea":
        return f.en ? str(f, f.max).optional() : null;
      case "rich":
        if (!f.en) return null;
        return f.mode === "inline" ? str(f, f.max).optional() : z.array(z.string().max(f.max)).max(500).optional();
      case "list": {
        const sub = f.item.filter((s) => s.en);
        if (!sub.length) return null;
        return z.array(z.object(Object.fromEntries(sub.map((s) => [s.key, z.string().max(s.max, msg(s.label, s.max)).optional()])))).max(f.max).optional();
      }
      case "cards":
        return z.array(z.object({ title: z.string().max(120).optional(), note: z.string().max(300).optional() })).max(f.max).optional();
      default:
        return null;
    }
  }
  const req = !!f.required;
  switch (f.kind) {
    case "text":
    case "textarea":
      return req ? str(f, f.max).trim().min(1, `Chưa nhập «${f.label}»`) : str(f, f.max).optional();
    case "rich":
      if (f.mode === "inline") return str(f, f.max).optional();
      return z
        .array(z.string())
        .max(500)
        .refine((a) => a.join("").length <= f.max, msg(f.label, f.max))
        .optional();
    case "image":
      return req ? photo : photo.nullable().optional();
    case "images":
      return z.array(photo).max(f.max).optional();
    case "video":
      return video.nullable().optional();
    case "select":
      return req ? z.enum(f.options.map((o) => o.value) as [string, ...string[]]) : z.string().max(60).optional();
    case "date":
      return req ? z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, `«${f.label}» phải dạng ngày/tháng/năm`) : z.string().regex(/^(\d{2}\/\d{2}\/\d{4})?$/).optional();
    case "time":
      return z.string().regex(/^(\d{2}:\d{2})?$/, `«${f.label}» phải dạng giờ:phút`).optional();
    case "pin":
      return z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) }).nullable().optional();
    case "list":
      return z.array(z.object(Object.fromEntries(f.item.map((s) => [s.key, z.string().max(s.max, msg(s.label, s.max))])))).max(f.max, `«${f.label}» tối đa ${f.max} dòng`).optional();
    case "cards":
      return z.array(z.object({ title: z.string().max(120), note: z.string().max(300), photo: photo.nullable() })).max(f.max).optional();
  }
}

/** Khoá "a.b.c" → schema lồng */
function nest(entries: [string, z.ZodType][]): z.ZodType {
  const tree: Record<string, unknown> = {};
  for (const [path, s] of entries) {
    const ks = path.split(".");
    let cur = tree;
    ks.forEach((k, i) => {
      if (i === ks.length - 1) cur[k] = s;
      else cur = (cur[k] ??= {}) as Record<string, unknown>;
    });
  }
  const build = (node: Record<string, unknown>): z.ZodType =>
    z.object(Object.fromEntries(Object.entries(node).map(([k, v]) => [k, v instanceof z.ZodType ? v : build(v as Record<string, unknown>)])));
  return build(tree);
}

export function dataSchema(fields: Field[]) {
  return nest(fields.flatMap((f) => { const s = fieldSchema(f, false); return s ? [[f.key, s] as [string, z.ZodType]] : []; }));
}

export function enSchema(fields: Field[]) {
  const partial = (s: z.ZodType): z.ZodType => (s instanceof z.ZodObject ? z.object(Object.fromEntries(Object.entries(s.shape).map(([k, v]) => [k, partial(v as z.ZodType)]))).optional() : s);
  return partial(nest(fields.flatMap((f) => { const s = fieldSchema(f, true); return s ? [[f.key, s] as [string, z.ZodType]] : []; })));
}
