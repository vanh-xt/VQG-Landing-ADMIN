import { requireUser } from "../../../../lib/auth";
import { HttpError, handle, json } from "../../../../lib/http";
import { MAX_UPLOAD, listMedia, saveUpload, toPhoto } from "../../../../lib/media";
import { photoCatalog } from "../../../../lib/view";

export const GET = handle(async (req: Request) => {
  requireUser(req);
  const uploads = listMedia().map((m) => ({ ...m, photo: toPhoto(m) }));
  const catalog = Object.entries(photoCatalog()).map(([name, photo]) => ({ name, photo }));
  return json({ uploads, catalog });
});

export const POST = handle(async (req: Request) => {
  const u = requireUser(req);
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_UPLOAD + 100_000) throw new HttpError(413, "Ảnh quá 15 MB");
  const f = await req.formData().catch(() => null);
  const file = f?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Chưa chọn file");
  if (file.size > MAX_UPLOAD) throw new HttpError(413, "Ảnh quá 15 MB");
  const m = await saveUpload(Buffer.from(await file.arrayBuffer()), String(f!.get("alt") ?? ""), String(f!.get("author") ?? ""), u.id);
  return json({ ...m, photo: toPhoto(m) }, 201);
});
