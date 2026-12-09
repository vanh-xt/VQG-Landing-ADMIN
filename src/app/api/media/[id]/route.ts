import { getMedia, readMediaFile } from "../../../../lib/media";

/** Ảnh công khai cho web khách. Tên file ngẫu nhiên, không đổi nội dung → cache lâu. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = getMedia((await ctx.params).id);
  const buf = m && readMediaFile(m);
  if (!m || !buf) return new Response("Không có ảnh", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: { "content-type": m.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "access-control-allow-origin": "*" },
  });
}
