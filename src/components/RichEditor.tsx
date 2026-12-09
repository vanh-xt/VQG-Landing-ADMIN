"use client";
/**
 * Khung soạn thảo kiểu Word (Tiptap). Chỉ bật những định dạng web khách hiện được:
 *   inline / article: đậm, nghiêng, link; article thêm tiêu đề, danh sách, trích dẫn, ảnh.
 *   plain: chỉ đoạn văn.
 * Dán từ Word: khung chỉ giữ những gì nằm trong danh sách trên, mọi style / font / màu bị bỏ.
 */
import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import { FONTS, fromDoc, safeHref, textLength, toDoc, type Mode, type PMNode } from "../lib/richtext";
import { Font } from "./tiptap-font";
import { photoUrl } from "../shared/groups";
import MediaPicker from "./MediaPicker";
import { Video } from "./tiptap-video";
import VideoDialog from "./VideoDialog";

type Props = { mode: Mode; value: string | string[] | undefined; onChange: (v: string | string[]) => void; label: string; max: number; tone?: "en" };


const I = ({ d }: { d: string }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const ICON = {
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  quote: "M7 7h4v4c0 3-2 5-4 6M14 7h4v4c0 3-2 5-4 6",
  image: "M4 5h16v14H4zM4 15l4-4 5 5M14 14l2-2 4 4M15.5 9h.01",
  video: "M3 6h13v12H3zM16 10l5-3v10l-5-3",
  clear: "M6 6l12 12M7 4h10M12 4l-3 16",
  undo: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
  redo: "m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3",
};

function Btn({ on, onClick, label, children, disabled }: { on?: boolean; onClick: () => void; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid h-7 min-w-7 place-items-center rounded px-1.5 text-[13px] transition disabled:opacity-30 ${on ? "bg-ink text-white" : "text-ink/70 hover:bg-paper"}`}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, mode }: { editor: Editor; mode: Mode }) {
  const [picking, setPicking] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      link: e.isActive("link"),
      h2: e.isActive("heading", { level: 2 }),
      ul: e.isActive("bulletList"),
      quote: e.isActive("blockquote"),
      font: (e.getAttributes("font").font as string | undefined) ?? "",
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = prompt("Địa chỉ link (https://… hoặc đường dẫn trong web như /tuyen-tham-quan/). Để trống để bỏ link.", prev ?? "https://");
    if (url === null) return;
    if (!url.trim() || url.trim() === "https://") return void editor.chain().focus().extendMarkRange("link").unsetLink().run();
    const href = safeHref(url);
    if (!href) return alert("Link phải bắt đầu bằng https:// hoặc / (đường dẫn trong web).");
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  };
  if (mode === "plain") {
    return (
      <div className="sticky top-[85px] z-10 flex items-center gap-0.5 border-b border-line bg-white px-1.5 py-1">
        <Btn label="Hoàn tác (Ctrl+Z)" disabled={!s.undo} onClick={() => editor.chain().focus().undo().run()}><I d={ICON.undo} /></Btn>
        <Btn label="Làm lại (Ctrl+Y)" disabled={!s.redo} onClick={() => editor.chain().focus().redo().run()}><I d={ICON.redo} /></Btn>
        <span className="ml-2 text-[11px] text-ink/40">Đoạn văn thường · Enter để xuống đoạn mới</span>
      </div>
    );
  }
  return (
    <div className="sticky top-[85px] z-10 flex flex-wrap items-center gap-0.5 border-b border-line bg-white px-1.5 py-1">
      <select
        aria-label="Font chữ"
        title="Font chữ cho phần đang bôi đen"
        value={s.font}
        onChange={(e) => {
          const v = e.target.value;
          e.currentTarget.blur();
          if (v) editor.chain().focus().setFont(v).run();
          else editor.chain().focus().unsetFont().run();
          // trả con trỏ về khung soạn thảo để gõ tiếp (không thì phím gõ sẽ đổi font trong ô chọn)
          requestAnimationFrame(() => editor.commands.focus());
        }}
        className="mr-1 h-7 max-w-44 rounded border border-line bg-white px-1.5 text-[12px] text-ink/80 outline-none focus:border-moss-deep"
        style={{ fontFamily: FONTS.find((f) => f.key === s.font)?.family }}
      >
        <option value="" style={{ fontFamily: "var(--font-sans)" }}>Font mặc định</option>
        {[...new Set(FONTS.map((f) => f.group))].map((g) => (
          <optgroup key={g} label={g}>
            {FONTS.filter((f) => f.group === g).map((f) => <option key={f.key} value={f.key} style={{ fontFamily: f.family }}>{f.label}</option>)}
          </optgroup>
        ))}
      </select>
      <Btn label="Đậm (Ctrl+B)" on={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}><b>B</b></Btn>
      <Btn label="Nghiêng (Ctrl+I)" on={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><i className="font-serif">I</i></Btn>
      <Btn label="Chèn / sửa link" on={s.link} onClick={setLink}><I d={ICON.link} /></Btn>
      {mode === "article" && (
        <>
          <span className="mx-1 h-4 w-px bg-line" />
          <Btn label="Tiêu đề mục" on={s.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><span className="text-xs font-semibold">H2</span></Btn>
          <Btn label="Danh sách gạch đầu dòng" on={s.ul} onClick={() => editor.chain().focus().toggleBulletList().run()}><I d={ICON.list} /></Btn>
          <Btn label="Trích dẫn" on={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}><I d={ICON.quote} /></Btn>
          <Btn label="Chèn ảnh" onClick={() => setPicking(true)}><I d={ICON.image} /></Btn>
          <Btn label="Chèn video" onClick={() => setVideoOpen(true)}><I d={ICON.video} /></Btn>
        </>
      )}
      <span className="mx-1 h-4 w-px bg-line" />
      <Btn label="Bỏ định dạng" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}><I d={ICON.clear} /></Btn>
      <Btn label="Hoàn tác (Ctrl+Z)" disabled={!s.undo} onClick={() => editor.chain().focus().undo().run()}><I d={ICON.undo} /></Btn>
      <Btn label="Làm lại (Ctrl+Y)" disabled={!s.redo} onClick={() => editor.chain().focus().redo().run()}><I d={ICON.redo} /></Btn>
      {videoOpen && (
        <VideoDialog
          onClose={() => setVideoOpen(false)}
          onInsert={(v) => {
            setVideoOpen(false);
            editor.chain().focus().setVideo(v).createParagraphNear().run();
          }}
        />
      )}
      {picking && (
        <MediaPicker
          onClose={() => setPicking(false)}
          onPick={(p) => {
            setPicking(false);
            const src = p.id.startsWith("/") || /^https?:/.test(p.id) ? p.id : photoUrl(p, 1600);
            editor.chain().focus().setImage({ src, alt: p.alt }).run();
          }}
        />
      )}
    </div>
  );
}

export default function RichEditor({ mode, value, onChange, label, max, tone }: Props) {
  const last = useRef<string>(JSON.stringify(value ?? (mode === "inline" ? "" : [])));
  /** Các giá trị chính khung này đã gửi ra. Form có thể trả lại giá trị cũ hơn (render trễ) – không được nạp đè lên chữ đang gõ. */
  const emitted = useRef(new Set<string>());
  const [len, setLen] = useState(textLength(value));
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: mode === "article" ? { levels: [2] } : false,
        bulletList: mode === "article" ? {} : false,
        listItem: mode === "article" ? {} : false,
        listKeymap: mode === "article" ? {} : false,
        blockquote: mode === "article" ? {} : false,
        orderedList: false,
        codeBlock: false,
        code: false,
        strike: false,
        underline: false,
        horizontalRule: false,
        hardBreak: false,
        bold: mode === "plain" ? false : {},
        italic: mode === "plain" ? false : {},
        link: mode === "plain" ? false : { openOnClick: false, autolink: true, isAllowedUri: (u) => !!safeHref(u) },
      }),
      ...(mode === "article" ? [Image.configure({ inline: false }), Video] : []),
      ...(mode === "plain" ? [] : [Font]),
    ],
    content: toDoc(mode, value),
    editorProps: {
      attributes: { class: `rich-content min-h-32 px-3 py-2.5 outline-none ${mode === "article" ? "min-h-72" : ""}`, "aria-label": label },
      // Bỏ rác của Word (chú thích điều kiện, thẻ o:p) trước khi dán
      transformPastedHTML: (html) => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<o:p>[\s\S]*?<\/o:p>/g, ""),
    },
    onUpdate: ({ editor: e }) => {
      const v = fromDoc(mode, e.getJSON() as PMNode);
      const s = JSON.stringify(v);
      setLen(textLength(v));
      if (s !== last.current) {
        last.current = s;
        emitted.current.add(s);
        if (emitted.current.size > 200) emitted.current.delete(emitted.current.values().next().value!);
        onChange(v);
      }
    },
  });

  // Giá trị đổi từ ngoài (vd khôi phục) → nạp lại khung
  useEffect(() => {
    const s = JSON.stringify(value ?? (mode === "inline" ? "" : []));
    if (!editor || s === last.current || emitted.current.has(s)) return;
    if (s === JSON.stringify(fromDoc(mode, editor.getJSON() as PMNode))) return;
    last.current = s;
    editor.commands.setContent(toDoc(mode, value), { emitUpdate: false });
    setLen(textLength(value));
  }, [value, editor, mode]);

  return (
    <div className={`rounded-lg border border-line focus-within:border-moss-deep focus-within:ring-2 focus-within:ring-moss/40 ${tone === "en" ? "bg-sky-50/40" : "bg-white"}`}>
      {editor && <Toolbar editor={editor} mode={mode} />}
      <EditorContent editor={editor} />
      <div className="flex justify-between border-t border-line px-3 py-1 text-[11px]">
        <span className={tone === "en" ? "text-sky-700/60" : "text-ink/40"}>{label}</span>
        <span className={len > max ? "font-medium text-red-600" : "text-ink/35"}>{len.toLocaleString("vi-VN")}/{max.toLocaleString("vi-VN")}</span>
      </div>
    </div>
  );
}
