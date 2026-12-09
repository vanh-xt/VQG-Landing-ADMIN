import { NextResponse, type NextRequest } from "next/server";

// Chỉ xem có cookie phiên không để chuyển về trang đăng nhập cho nhanh.
// Kiểm tra phiên thật nằm ở layout (trang) và requireUser (API).
export function proxy(req: NextRequest) {
  if (!req.cookies.get("wa_session")) {
    const url = new URL("/login", req.url);
    if (req.nextUrl.pathname !== "/") url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
}

export const config = {
  // Bỏ qua: API (tự kiểm), trang đăng nhập, file tĩnh, ảnh công khai
  matcher: ["/((?!api|login|_next|favicon.ico|media|editor-fonts).*)"],
};
