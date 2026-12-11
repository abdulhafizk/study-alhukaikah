import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Image from "@tiptap/extension-image";
import {
  Table as TableExt,
  TableRow,
  TableCell,
  TableHeader,
} from "@tiptap/extension-table";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline,
  Highlighter,
  Image as ImageIcon,
  PlaySquare,
  FileText,
  Video,
  List,
  ListOrdered,
  Code,
  Quote,
  Table,
  Rss,
  ChevronDown,
  Palette,
  Undo2,
  Redo2,
  Eye,
  Code2,
} from "lucide-react";
import MediaInsertModal from "./MediaInsertModal";

const HIGHLIGHT_COLORS = [
  { name: "Kuning", color: "#fef08a" },
  { name: "Hijau", color: "#bbf7d0" },
  { name: "Biru", color: "#bae6fd" },
  { name: "Merah Muda", color: "#fecdd3" },
];

const TEXT_COLORS = [
  { name: "Default", color: "" },
  { name: "Amber", color: "#f59e0b" },
  { name: "Emerald", color: "#10b981" },
  { name: "Sky Blue", color: "#38bdf8" },
  { name: "Rose", color: "#fb7185" },
];

export default function RichTextEditor({ value = "", onChange, flash }) {
  const [openMenu, setOpenMenu] = useState(null); // "heading" | "highlight" | "color" | null
  const [activeMediaModal, setActiveMediaModal] = useState(null);
  const [sourceMode, setSourceMode] = useState(false);

  // Flag untuk mencegah loop sinkronisasi saat guru mengetik
  const isInternalChange = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Markdown.configure({
        indentation: { style: "space", size: 2 },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Image.configure({ inline: false }),
      TableExt.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder:
          "Mulai tulis materi pembelajaran di sini seperti di Google Docs... Gunakan toolbar di atas untuk heading, gambar, video, tabel, atau blok kode.",
      }),
    ],
    content: value || "",
    contentType: "markdown",
    onUpdate: ({ editor: ed }) => {
      isInternalChange.current = true;
      const md = ed.getMarkdown();
      onChange?.(md);
    },
  });

  // Sinkronkan isi editor ketika guru berpindah modul di panel kiri
  useEffect(() => {
    if (!editor) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const currentMd = editor.getMarkdown();
    if ((value || "") !== currentMd) {
      editor.commands.setContent(value || "", { contentType: "markdown" });
    }
  }, [value, editor]);

  if (!editor) return null;

  const getCurrentBlockLabel = () => {
    if (editor.isActive("heading", { level: 1 })) return "Title (H1)";
    if (editor.isActive("heading", { level: 2 })) return "Heading 1 (H2)";
    if (editor.isActive("heading", { level: 3 })) return "Heading 2 (H3)";
    return "Normal text";
  };

  const handleMediaInserted = (type, cleanUrl, label) => {
    if (type === "image") {
      editor
        .chain()
        .focus()
        .setImage({ src: cleanUrl, alt: label || "Gambar Materi" })
        .run();
      return;
    }

    const tagMap = {
      youtube: `[youtube:${cleanUrl}]`,
      pdf: `[pdf:${cleanUrl}]`,
      video: `[video:${cleanUrl}]`,
      rss: `[rss:${cleanUrl}]`,
    };

    const tag = tagMap[type];
    if (tag) {
      editor
        .chain()
        .focus()
        .insertContent([
          { type: "paragraph", content: [{ type: "text", text: tag }] },
          { type: "paragraph" },
        ])
        .run();
    }
  };

  const wordCount = (value || "").trim()
    ? (value || "").trim().split(/\s+/).length
    : 0;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <>
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] focus-within:border-amber-500/70">
        {/* STICKY VISUAL TOOLBAR */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3 py-2 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-1">
            {!sourceMode && (
              <>
                {/* Undo & Redo */}
                <button
                  type="button"
                  onClick={() => editor.chain().focus().undo().run()}
                  disabled={!editor.can().undo()}
                  title="Undo (Ctrl+Z)"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().redo().run()}
                  disabled={!editor.can().redo()}
                  title="Redo (Ctrl+Y)"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

                {/* Dropdown Gaya Teks / Heading */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === "heading" ? null : "heading")
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium hover:border-amber-500"
                  >
                    <span>{getCurrentBlockLabel()}</span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </button>

                  {openMenu === "heading" && (
                    <div className="absolute left-0 top-full z-30 mt-1.5 w-48 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          editor.chain().focus().setParagraph().run();
                          setOpenMenu(null);
                        }}
                        className="flex w-full cursor-pointer items-center rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-subtle)]"
                      >
                        Normal text
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor
                            .chain()
                            .focus()
                            .toggleHeading({ level: 1 })
                            .run();
                          setOpenMenu(null);
                        }}
                        className="flex w-full cursor-pointer items-center rounded-xl px-3 py-2 text-left text-base font-extrabold hover:bg-[var(--bg-subtle)]"
                      >
                        Title (H1)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor
                            .chain()
                            .focus()
                            .toggleHeading({ level: 2 })
                            .run();
                          setOpenMenu(null);
                        }}
                        className="flex w-full cursor-pointer items-center rounded-xl px-3 py-2 text-left text-sm font-bold hover:bg-[var(--bg-subtle)]"
                      >
                        Heading 1 (H2)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor
                            .chain()
                            .focus()
                            .toggleHeading({ level: 3 })
                            .run();
                          setOpenMenu(null);
                        }}
                        className="flex w-full cursor-pointer items-center rounded-xl px-3 py-2 text-left text-xs font-bold hover:bg-[var(--bg-subtle)]"
                      >
                        Heading 2 (H3)
                      </button>
                    </div>
                  )}
                </div>

                <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

                {/* Bold, Italic, Underline */}
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  title="Tebal (Ctrl+B)"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("bold")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  title="Miring (Ctrl+I)"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("italic")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                  title="Garis Bawah (Ctrl+U)"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("underline")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>

                {/* Warna Teks */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === "color" ? null : "color")
                    }
                    title="Warna Teks"
                    className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                  >
                    <Palette className="h-3.5 w-3.5" />
                  </button>
                  {openMenu === "color" && (
                    <div className="absolute left-0 top-full z-30 mt-1.5 flex gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl">
                      {TEXT_COLORS.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          title={c.name}
                          onClick={() => {
                            if (c.color) {
                              editor.chain().focus().setColor(c.color).run();
                            } else {
                              editor.chain().focus().unsetColor().run();
                            }
                            setOpenMenu(null);
                          }}
                          className="h-5 w-5 cursor-pointer rounded-full border border-white/25"
                          style={{
                            backgroundColor: c.color || "#a8a29e",
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Highlight */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === "highlight" ? null : "highlight")
                    }
                    title="Stabilo / Highlight"
                    className={`cursor-pointer rounded-lg p-1.5 transition ${
                      editor.isActive("highlight")
                        ? "bg-amber-500/20 text-amber-400"
                        : "hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <Highlighter className="h-3.5 w-3.5" />
                  </button>
                  {openMenu === "highlight" && (
                    <div className="absolute left-0 top-full z-30 mt-1.5 flex gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl">
                      {HIGHLIGHT_COLORS.map((h) => (
                        <button
                          key={h.name}
                          type="button"
                          title={`Highlight ${h.name}`}
                          onClick={() => {
                            editor
                              .chain()
                              .focus()
                              .toggleHighlight({ color: h.color })
                              .run();
                            setOpenMenu(null);
                          }}
                          className="h-5 w-5 cursor-pointer rounded-md border border-black/20"
                          style={{ backgroundColor: h.color }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

                {/* Bullet List & Numbered List */}
                <button
                  type="button"
                  onClick={() =>
                    editor.chain().focus().toggleBulletList().run()
                  }
                  title="Daftar Poin"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("bulletList")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editor.chain().focus().toggleOrderedList().run()
                  }
                  title="Daftar Bernomor"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("orderedList")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </button>

                {/* Code Block, Quote, Table */}
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                  title="Blok Kode"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("codeBlock")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Code className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editor.chain().focus().toggleBlockquote().run()
                  }
                  title="Kutipan (Quote)"
                  className={`cursor-pointer rounded-lg p-1.5 transition ${
                    editor.isActive("blockquote")
                      ? "bg-amber-500/20 text-amber-400"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Quote className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run()
                  }
                  title="Sisipkan Tabel 3x3"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <Table className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

                {/* Media Insert Buttons */}
                <button
                  type="button"
                  onClick={() => setActiveMediaModal("image")}
                  title="Sisipkan Gambar"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-amber-500" />
                  <span className="hidden xl:inline">Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaModal("youtube")}
                  title="Sisipkan Link YouTube"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <PlaySquare className="h-3.5 w-3.5 text-red-500" />
                  <span className="hidden xl:inline">YouTube</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaModal("pdf")}
                  title="Sisipkan Dokumen PDF"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-400" />
                  <span className="hidden xl:inline">PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaModal("video")}
                  title="Sisipkan Video"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <Video className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden xl:inline">Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaModal("rss")}
                  title="Sisipkan RSS Feed"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <Rss className="h-3.5 w-3.5 text-orange-400" />
                  <span className="hidden xl:inline">RSS</span>
                </button>
              </>
            )}
          </div>

          {/* TOGGLE MODE VISUAL vs SUMBER MARKDOWN */}
          <button
            type="button"
            onClick={() => setSourceMode((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold hover:border-amber-500"
          >
            {sourceMode ? (
              <>
                <Eye className="h-3 w-3 text-amber-400" />
                <span>Kembali ke Mode Visual</span>
              </>
            ) : (
              <>
                <Code2 className="h-3 w-3 text-[var(--text-secondary)]" />
                <span>Sumber Markdown</span>
              </>
            )}
          </button>
        </div>

        {/* AREA EDITOR VISUAL (WYSIWYG) */}
        {sourceMode ? (
          <textarea
            rows={22}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            className="min-h-[440px] w-full resize-y bg-transparent p-5 font-mono text-xs leading-relaxed focus:outline-none"
          />
        ) : (
          <div className="tiptap-editor-area px-6 py-4">
            <EditorContent editor={editor} />
          </div>
        )}

        {/* FOOTER STATUS BAR */}
        <div className="flex items-center justify-between rounded-b-2xl border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 px-4 py-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            {wordCount} kata · Estimasi baca ~{readingMinutes} menit
          </span>
          <span>WYSIWYG Visual Editor · Tekan Ctrl + S untuk menyimpan</span>
        </div>
      </div>

      <MediaInsertModal
        type={activeMediaModal}
        onClose={() => setActiveMediaModal(null)}
        onInsert={handleMediaInserted}
        flash={flash}
      />
    </>
  );
}