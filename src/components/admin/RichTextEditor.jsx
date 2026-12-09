import { useRef, useState } from "react";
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
} from "lucide-react";

const TEXT_STYLES = [
  { label: "Normal text", prefix: "", className: "text-xs" },
  { label: "Title", prefix: "# ", className: "text-lg font-extrabold" },
  { label: "Subtitle", prefix: "### *", suffix: "*", className: "text-sm italic text-[var(--text-secondary)]" },
  { label: "Heading 1", prefix: "## ", className: "text-base font-bold" },
  { label: "Heading 2", prefix: "### ", className: "text-sm font-bold" },
  { label: "Heading 3", prefix: "#### ", className: "text-xs font-bold" },
];

const HIGHLIGHT_COLORS = [
  { name: "Kuning", bg: "#fef08a", text: "#1c1917" },
  { name: "Hijau", bg: "#bbf7d0", text: "#14532d" },
  { name: "Biru", bg: "#bae6fd", text: "#0c4a6e" },
  { name: "Merah Muda", bg: "#fecdd3", text: "#881337" },
];

const TEXT_COLORS = [
  { name: "Amber", color: "#f59e0b" },
  { name: "Emerald", color: "#10b981" },
  { name: "Sky Blue", color: "#38bdf8" },
  { name: "Rose", color: "#fb7185" },
];

export default function RichTextEditor({ value, onChange }) {
  const textareaRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null); // "heading" | "highlight" | "color" | null
  const [selectedStyleLabel, setSelectedStyleLabel] = useState("Normal text");

  // Sisipkan format membungkus teks yang dipilih (Bold, Italic, Underline, Highlight, dll)
  const wrapSelection = (before, after = "", placeholder = "teks") => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const nextValue =
      value.slice(0, start) + before + selected + after + value.slice(end);

    onChange(nextValue);
    setOpenMenu(null);

    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length
      );
    });
  };

  // Sisipkan blok baru (List, Table, Media, RSS, Quote, Code Block)
  const insertBlock = (snippet) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const needsNewline = start > 0 && value[start - 1] !== "\n" ? "\n\n" : "";
    const insertion = `${needsNewline}${snippet}\n`;
    const nextValue = value.slice(0, start) + insertion + value.slice(start);

    onChange(nextValue);
    setOpenMenu(null);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleInsertMedia = (type) => {
    const prompts = {
      image: "Masukkan URL Gambar (https://...):",
      youtube: "Masukkan Link Video YouTube (https://www.youtube.com/watch?v=...):",
      pdf: "Masukkan URL File PDF (https://.../*.pdf):",
      video: "Masukkan URL File Video langsung (.mp4 / .webm):",
      rss: "Masukkan URL RSS Feed (https://.../feed.xml):",
    };

    const url = window.prompt(prompts[type]);
    if (!url || !url.trim()) return;
    const cleanUrl = url.trim();

    if (type === "image") {
      const alt = window.prompt("Deskripsi/Alt Gambar (opsional):", "Gambar Materi") || "Gambar";
      insertBlock(`![${alt}](${cleanUrl})`);
    } else if (type === "youtube") {
      insertBlock(`[youtube:${cleanUrl}]`);
    } else if (type === "pdf") {
      insertBlock(`[pdf:${cleanUrl}]`);
    } else if (type === "video") {
      insertBlock(`[video:${cleanUrl}]`);
    } else if (type === "rss") {
      insertBlock(`[rss:${cleanUrl}]`);
    }
  };

  return (
    <div className="overflow-visible rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] focus-within:border-amber-600">
      {/* TOOLBAR PEMFORMATAN */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 rounded-t-2xl">
        {/* Dropdown Ukuran Heading / Jenis Teks */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu(openMenu === "heading" ? null : "heading")
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium hover:border-amber-500"
          >
            <span>{selectedStyleLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </button>

          {openMenu === "heading" && (
            <div className="absolute left-0 top-full z-30 mt-1.5 w-48 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-xl">
              {TEXT_STYLES.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => {
                    setSelectedStyleLabel(st.label);
                    if (st.prefix) {
                      wrapSelection(st.prefix, st.suffix || "", st.label);
                    } else {
                      setOpenMenu(null);
                    }
                  }}
                  className={`flex w-full cursor-pointer items-center rounded-xl px-3 py-2 text-left hover:bg-[var(--bg-subtle)] ${st.className}`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

        {/* Bold, Italic, Underline */}
        <button
          type="button"
          onClick={() => wrapSelection("**", "**", "teks tebal")}
          title="Bold"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("*", "*", "teks miring")}
          title="Italic"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("<u>", "</u>", "garis bawah")}
          title="Underline"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>

        {/* Warna Teks */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "color" ? null : "color")}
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
                  onClick={() =>
                    wrapSelection(
                      `<span style="color:${c.color}">`,
                      "</span>",
                      "teks berwarna"
                    )
                  }
                  className="h-5 w-5 cursor-pointer rounded-full border border-white/20"
                  style={{ backgroundColor: c.color }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Highlight Color */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu(openMenu === "highlight" ? null : "highlight")
            }
            title="Highlight Warna"
            className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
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
                  onClick={() =>
                    wrapSelection(
                      `<mark style="background:${h.bg};color:${h.text}">`,
                      "</mark>",
                      "stabilo"
                    )
                  }
                  className="h-5 w-5 cursor-pointer rounded-md border border-black/20"
                  style={{ backgroundColor: h.bg }}
                />
              ))}
            </div>
          )}
        </div>

        <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

        {/* Bullet List & Number List */}
        <button
          type="button"
          onClick={() => insertBlock("- Poin pertama\n- Poin kedua\n- Poin ketiga")}
          title="Bullet List"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => insertBlock("1. Langkah pertama\n2. Langkah kedua\n3. Langkah ketiga")}
          title="Numbered List"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>

        {/* Code Tag, Quote Tag, Table */}
        <button
          type="button"
          onClick={() =>
            insertBlock("```js\n// Tulis kode di sini\nconsole.log('Halo!');\n```")
          }
          title="Blok Kode (Code Tag)"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <Code className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => insertBlock("> Catatan penting atau kutipan materi...")}
          title="Quote Tag"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            insertBlock(
              "| Kolom 1 | Kolom 2 | Kolom 3 |\n| :--- | :--- | :--- |\n| Baris 1 | Data | Data |\n| Baris 2 | Data | Data |"
            )
          }
          title="Sisipkan Tabel"
          className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
        >
          <Table className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-4 w-[1px] bg-[var(--border-hairline)]" />

        {/* Insert Image, YouTube, PDF, Video, RSS */}
        <button
          type="button"
          onClick={() => handleInsertMedia("image")}
          title="Insert Gambar (URL)"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
        >
          <ImageIcon className="h-3.5 w-3.5 text-amber-500" />
          <span className="hidden sm:inline">Image</span>
        </button>
<button
          type="button"
          onClick={() => handleInsertMedia("youtube")}
          title="Insert Link YouTube"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
        >
          <PlaySquare className="h-3.5 w-3.5 text-red-500" />
          <span className="hidden sm:inline">YouTube</span>
        </button>
        <button
          type="button"
          onClick={() => handleInsertMedia("pdf")}
          title="Insert Dokumen PDF"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
        >
          <FileText className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden sm:inline">PDF</span>
        </button>
        <button
          type="button"
          onClick={() => handleInsertMedia("video")}
          title="Insert Video (MP4/WebM)"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
        >
          <Video className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Video</span>
        </button>
        <button
          type="button"
          onClick={() => handleInsertMedia("rss")}
          title="Insert RSS Feed"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
        >
          <Rss className="h-3.5 w-3.5 text-orange-400" />
          <span className="hidden sm:inline">RSS</span>
        </button>
      </div>

      {/* AREA TULIS */}
      <textarea
        ref={textareaRef}
        rows={15}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Tulis materi di sini atau gunakan tombol pemformatan di atas..."
        className="w-full resize-y rounded-b-2xl bg-transparent p-4 font-mono text-xs leading-relaxed focus:outline-none"
      />
    </div>
  );
}