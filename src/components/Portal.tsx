"use client";
/** Đưa hộp thoại ra thẳng <body>: không bị cha (sticky, transform, backdrop-filter, z-index) nhốt hay che */
import { createPortal } from "react-dom";

export default function Portal({ children }: { children: React.ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
