/** Nhãn dùng chung cho máy chủ và trình duyệt (không import gì phía máy chủ) */
export const STATUSES = ["new", "received", "processing", "done", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = { new: "Mới", received: "Đã tiếp nhận", processing: "Đang xử lý", done: "Hoàn tất", cancelled: "Huỷ" };
export const NEXT: Record<Status, Status[]> = {
  new: ["received", "cancelled"],
  received: ["processing", "done", "cancelled"],
  processing: ["done", "cancelled"],
  done: ["processing"],
  cancelled: ["received"],
};
export const KINDS = { tour: "Tham quan / đặt tour", "luu-tru": "Lưu trú", "an-uong": "Ăn uống", "dua-don": "Đưa đón", khac: "Khác" } as const;
export type Kind = keyof typeof KINDS;
export const NEXT_ACTION: Record<Status, string> = { new: "Mở lại", received: "Tiếp nhận", processing: "Bắt đầu xử lý", done: "Hoàn tất", cancelled: "Huỷ đơn" };
