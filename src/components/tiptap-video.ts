/** Khối video trong thân bài (Tiptap): file mp4/webm hoặc YouTube, có chú thích. Lưu ra "!video[chú thích](link)". */
import { Node, mergeAttributes } from "@tiptap/core";
import { youtubeId } from "../lib/richtext";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    video: { setVideo: (o: { src: string; caption?: string }) => ReturnType };
  }
}

export const Video = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { src: { default: null }, caption: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "figure[data-video]", getAttrs: (el) => ({ src: (el as HTMLElement).dataset.src, caption: (el as HTMLElement).dataset.caption ?? "" }) }];
  },
  renderHTML({ HTMLAttributes }) {
    const { src, caption } = HTMLAttributes as { src: string; caption: string };
    const yt = youtubeId(src ?? "");
    const media = yt
      ? ["iframe", { src: `https://www.youtube-nocookie.com/embed/${yt}`, allowfullscreen: "true", class: "video-frame" }]
      : ["video", { src, controls: "true", preload: "metadata", class: "video-frame" }];
    return ["figure", mergeAttributes({ "data-video": "", "data-src": src, "data-caption": caption, class: "video-block" }), media, ["figcaption", {}, caption ? `🎬 ${caption}` : "🎬 (chưa có chú thích)"]];
  },
  addCommands() {
    return { setVideo: (o) => ({ commands }) => commands.insertContent({ type: this.name, attrs: o }) };
  },
});
