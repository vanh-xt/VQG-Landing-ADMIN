/**
 * Thư viện ảnh: kiểm byte đầu (không tin đuôi file), nén WebP rộng tối đa 2400px, lưu ở STORAGE_DIR.
 * Sau này lên Cloudflare thì thay chỗ đọc/ghi file bằng R2.
 */
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { all, one, run } from "../db";
import { HttpError } from "./http";
import type { Photo } from "../shared/groups";

export const MAX_UPLOAD = 15 * 1024 * 1024;
const MAX_WIDTH = 2400;

export const storageDir = () => resolve(process.cwd(), process.env.STORAGE_DIR || "storage");

export type Media = { id: string; file: string; mime: string; width: number | null; height: number | null; bytes: number; alt: string; author: string; created_at: number };

export function sniff(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (Buffer.from(b.subarray(0, 4)).toString() === "RIFF" && Buffer.from(b.subarray(8, 12)).toString() === "WEBP") return "image/webp";
  return null;
}

export const toPhoto = (m: Pick<Media, "id" | "alt" | "author">): Photo => ({ id: `/api/media/${m.id}`, alt: m.alt, author: m.author });

/** maxBytes: tải qua web giới hạn 15 MB; script nạp thư mục trên máy cho phép lớn hơn (ảnh panorama flycam) */
export async function saveUpload(buf: Buffer, alt: string, author: string, by: number | null, maxBytes = MAX_UPLOAD): Promise<Media> {
  if (buf.length > maxBytes) throw new HttpError(413, "Ảnh quá 15 MB");
  const kind = sniff(buf);
  if (!kind) throw new HttpError(400, "Chỉ nhận ảnh JPEG, PNG hoặc WebP");
  alt = alt.trim();
  author = author.trim();
  if (!alt) throw new HttpError(400, "Chưa nhập mô tả ảnh (để người khiếm thị và Google hiểu ảnh)");
  if (alt.length > 300 || author.length > 120) throw new HttpError(400, "Mô tả hoặc tác giả quá dài");

  let out = buf, mime: string = kind, width: number | null = null, height: number | null = null;
  try {
    const sharp = (await import("sharp")).default;
    const r = await sharp(buf, { limitInputPixels: 100_000_000 }).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    out = r.data;
    mime = "image/webp";
    width = r.info.width;
    height = r.info.height;
  } catch (e) {
    // Ảnh hỏng → báo lỗi. sharp không chạy được trên máy → giữ ảnh gốc.
    if (e instanceof Error && /Input buffer|unsupported image|corrupt|bad seek|VipsJpeg|premature/i.test(e.message)) throw new HttpError(400, "File ảnh bị hỏng");
    if (!(e instanceof Error && /Cannot find module|sharp/i.test(e.message))) throw new HttpError(400, "Không đọc được ảnh");
  }
  const id = randomBytes(12).toString("base64url");
  const ext = mime === "image/webp" ? "webp" : mime === "image/png" ? "png" : "jpg";
  const file = `${id}.${ext}`;
  mkdirSync(storageDir(), { recursive: true });
  const tmp = join(storageDir(), `.${file}.tmp`);
  writeFileSync(tmp, out);
  renameSync(tmp, join(storageDir(), file));
  const m: Media = { id, file, mime, width, height, bytes: out.length, alt, author: author || "Không rõ", created_at: Date.now() };
  run("INSERT INTO media (id, file, mime, width, height, bytes, alt, author, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", m.id, m.file, m.mime, m.width, m.height, m.bytes, m.alt, m.author, m.created_at, by);
  return m;
}

export const getMedia = (id: string) => (/^[A-Za-z0-9_-]{8,40}$/.test(id) ? one<Media>("SELECT * FROM media WHERE id = ?", id) ?? null : null);
export const listMedia = () => all<Media>("SELECT * FROM media ORDER BY created_at DESC");

export function readMediaFile(m: Media) {
  const p = join(storageDir(), m.file);
  return existsSync(p) ? readFileSync(p) : null;
}

/** Bài nào đang dùng ảnh này (tìm trong JSON nội dung) */
export const usedBy = (id: string) => all<{ grp: string; slug: string }>("SELECT grp, slug FROM content WHERE data LIKE ? OR en LIKE ?", `%/api/media/${id}"%`, `%/api/media/${id}"%`);

export function deleteMedia(id: string) {
  const m = getMedia(id);
  if (!m) throw new HttpError(404, "Không có ảnh này");
  const u = usedBy(id);
  if (u.length) throw new HttpError(409, `Ảnh đang được dùng ở ${u.length} chỗ, gỡ khỏi bài trước rồi mới xoá được`, { usedBy: u });
  run("DELETE FROM media WHERE id = ?", id);
  rmSync(join(storageDir(), m.file), { force: true });
}

export function updateMedia(id: string, alt: string, author: string) {
  if (!getMedia(id)) throw new HttpError(404, "Không có ảnh này");
  if (!alt.trim()) throw new HttpError(400, "Chưa nhập mô tả ảnh");
  run("UPDATE media SET alt = ?, author = ? WHERE id = ?", alt.trim().slice(0, 300), author.trim().slice(0, 120), id);
}
