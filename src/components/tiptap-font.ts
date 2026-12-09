/** Font cho đoạn chữ được bôi đen (chỉ các font trong FONTS). Lưu ra {{f:khoá|chữ}}. */
import { Mark, mergeAttributes } from "@tiptap/core";
import { FONTS, isFont } from "../lib/richtext";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    font: { setFont: (font: string) => ReturnType; unsetFont: () => ReturnType };
  }
}

export const Font = Mark.create({
  name: "font",
  addAttributes() {
    return { font: { default: null } };
  },
  parseHTML() {
    return [{ tag: "span[data-font]", getAttrs: (el) => (isFont((el as HTMLElement).dataset.font) ? { font: (el as HTMLElement).dataset.font } : false) }];
  },
  renderHTML({ HTMLAttributes }) {
    const f = FONTS.find((x) => x.key === HTMLAttributes.font);
    return ["span", mergeAttributes({ "data-font": HTMLAttributes.font, style: f ? `font-family: ${f.family}` : "" }), 0];
  },
  addCommands() {
    return {
      setFont: (font) => ({ commands }) => (isFont(font) ? commands.setMark(this.name, { font }) : commands.unsetMark(this.name)),
      unsetFont: () => ({ commands }) => commands.unsetMark(this.name),
    };
  },
});
