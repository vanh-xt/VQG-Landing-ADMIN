import { createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import { getMedia, mediaPath } from "../../../../lib/media";

const HEAD = { "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "access-control-allow-origin": "*", "accept-ranges": "bytes" };

/**
 * Ảnh / video công khai cho web khách. Tên file ngẫu nhiên, nội dung không đổi → cache lâu.
 * Hỗ trợ Range (trả 206) để trình duyệt tua video và không phải tải cả file.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = getMedia((await ctx.params).id);
  let size = 0;
  try {
    if (m) size = statSync(mediaPath(m)).size;
  } catch {
    /* file mất */
  }
  if (!m || !size) return new Response("Không có file", { status: 404 });
  const stream = (start: number, end: number) => Readable.toWeb(createReadStream(mediaPath(m), { start, end })) as ReadableStream;

  const range = req.headers.get("range");
  if (range) {
    const r = range.match(/^bytes=(\d*)-(\d*)$/);
    let start = r && r[1] ? Number(r[1]) : NaN;
    let end = r && r[2] ? Number(r[2]) : size - 1;
    if (r && !r[1] && r[2]) [start, end] = [Math.max(0, size - Number(r[2])), size - 1]; // "bytes=-500": 500 byte cuối
    if (!r || isNaN(start) || start >= size || end < start) return new Response(null, { status: 416, headers: { ...HEAD, "content-range": `bytes */${size}` } });
    end = Math.min(end, size - 1);
    return new Response(stream(start, end), { status: 206, headers: { ...HEAD, "content-type": m.mime, "content-length": String(end - start + 1), "content-range": `bytes ${start}-${end}/${size}` } });
  }
  return new Response(stream(0, size - 1), { headers: { ...HEAD, "content-type": m.mime, "content-length": String(size) } });
}
