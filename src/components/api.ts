/** Gọi API quản trị từ trình duyệt; lỗi thì ném Error với câu báo tiếng Việt từ máy chủ */
export async function api<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: body instanceof FormData || body === undefined ? undefined : { "content-type": "application/json" },
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (r.status === 401) location.href = "/login";
  if (!r.ok) throw Object.assign(new Error(data.error ?? `Lỗi ${r.status}`), { status: r.status, data });
  return data;
}
