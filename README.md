# Web admin – Vườn Quốc gia Xuân Thủy

Khu quản trị cho web khách `../vung-dat-ngap-nuoc-source`. Next.js 16 + SQLite (`node:sqlite`, có sẵn trong Node ≥ 22.5). Chạy nội bộ ở cổng **3001**.

Làm được 4 việc:
- **Tổng quan**: khách và lượt xem theo ngày (7/30/90 ngày), trang xem nhiều, nguồn vào, thiết bị, ngôn ngữ, đơn đang chờ.
- **Đơn liên hệ**: form Liên hệ trên web gửi về đây. Luồng Mới → Đã tiếp nhận → Đang xử lý → Hoàn tất / Huỷ, có người phụ trách, ghi chú nội bộ và dòng thời gian. Mục **Khách hàng** gom đơn theo số điện thoại.
- **Nội dung web**: menu trái đi theo menu của web. Sửa chữ VI/EN đặt cạnh nhau, ảnh, lịch trình, ghim bản đồ; thêm / ẩn / xoá / kéo đổi thứ tự. Mỗi lần lưu giữ một bản lịch sử để khôi phục.
- **Khung soạn thảo Tiptap**: đậm, nghiêng, link; riêng thân bài tin tức có thêm tiêu đề mục, danh sách, trích dẫn, ảnh. Dán từ Word tự bỏ định dạng rác.

## Chạy lần đầu

```bash
npm install
cp .env.example .env.local
npm run seed                      # nạp nội dung từ code web (chỉ khi CSDL trống)
npm run admin:create -- admin@xuanthuy.vn "<mật khẩu>" "Tên"
npm run import:photos -- "../../data input/picture/VQG Xuân Thủy"   # (tuỳ chọn) nạp ảnh gốc
npm run dev                       # http://localhost:3001
```

Web khách đọc admin khi `.env.local` của web có:
```
CMS_URL=http://localhost:3001              # máy chủ web đọc nội dung
NEXT_PUBLIC_CMS_URL=http://localhost:3001  # trình duyệt gửi form + đếm lượt xem
```
Bỏ hai dòng đó thì web build tĩnh `out/` như cũ. Admin tắt hay lỗi thì web tự dùng dữ liệu dựng sẵn.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` / `npm run build && npm start` | chạy dev / bản chạy thật |
| `npm test` | 59 test: đăng nhập, hợp đồng API với web, nội dung, ảnh, chuyển đổi Tiptap, đơn liên hệ, thống kê |
| `npm run typecheck` | kiểm kiểu |
| `npm run seed -- --force` | **xoá** nội dung + lịch sử rồi nạp lại từ code web |
| `npm run admin:create -- <email> <mk>` | tạo hoặc đặt lại mật khẩu quản trị (quên mật khẩu thì dùng lệnh này) |
| `npm run backup` | sao lưu CSDL + ảnh ra `backups/<ngày-giờ>/` |

## Dữ liệu – PHẢI SAO LƯU
- `.data/admin.db`: toàn bộ nội dung, đơn, tài khoản, thống kê.
- `storage/`: ảnh tải lên.

Mất hai thứ này là mất hết. Chạy `npm run backup` định kỳ rồi chép thư mục `backups/` ra chỗ khác.

## Ghi chú kỹ thuật
- Hợp đồng với web: `/api/public/site` version 1, đúng khuôn `src/lib/cms-types.ts` của web. Test `tests/site-contract.test.ts` đưa output qua `fromCms()` của web và so với dữ liệu dựng sẵn.
- `src/shared/pages-def.ts` chép nguyên từ web (`src/lib/pages-def.ts`). Sửa bên web thì chép lại sang đây.
- Bản tiếng Anh: web ghép Việt → Anh theo **vị trí**, nên các đoạn hay dòng của bản Anh phải cùng thứ tự với bản Việt. Form sẽ cảnh báo khi số đoạn lệch nhau.
- Đếm lượt xem không dùng cookie, không lưu IP: mã khách = băm(IP + trình duyệt + muối đổi mỗi ngày). Dữ liệu thô giữ 90 ngày, sau đó gộp theo ngày.
- Chạy qua https thì đặt `COOKIE_SECURE=1`.
- Lên Cloudflare sau này: SQLite chuyển sang D1 (cùng câu SQL), `storage/` chuyển sang R2 (chỉ đụng `src/lib/media.ts`).
