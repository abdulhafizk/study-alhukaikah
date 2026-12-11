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
  Columns2,
  Eye,
  PenLine,
} from "lucide-react";
import MediaInsertModal from "./MediaInsertModal";
import MarkdownRenderer from "../MarkdownRenderer";

const TEXT_STYLES = [
  { label: "Normal text", prefix: "", className: "text-xs" },
  { label: "Title", prefix: "# ", className: "text-lg font-extrabold" },
  {
    label: "Subtitle",
    prefix: "### *",
    suffix: "*",
    className: "text-sm italic text-[var(--text-secondary)]",
  },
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

export default function RichTextEditor({ value, onChange, flash }) {
  const textareaRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null);
  const [selectedStyleLabel, setSelectedStyleLabel] = useState("Normal text");
  const [activeMediaModal, setActiveMediaModal] = useState(null);
  const [viewMode, setViewMode] = useState("write"); // "write" | "split" | "preview"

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

  const handleMediaInserted = (type, cleanUrl, label) => {
    if (type === "image") {
      insertBlock(`![${label || "Gambar Materi"}](${cleanUrl})`);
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

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <>
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] focus-within:border-amber-500/70">
        {/* STICKY TOOLBAR */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3 py-2 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-1">
            {viewMode !== "preview" && (
              <>
                {/* Dropdown Gaya Teks */}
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

                <button
                  type="button"
                  onClick={() => wrapSelection("**", "**", "teks tebal")}
                  title="Tebal (Bold)"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection("*", "*", "teks miring")}
                  title="Miring (Italic)"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection("<u>", "</u>", "garis bawah")}
                  title="Garis Bawah"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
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

                {/* Highlight */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === "highlight" ? null : "highlight")
                    }
                    title="Stabilo / Highlight"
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

                <button
                  type="button"
                  onClick={() =>
                    insertBlock("- Poin pertama\n- Poin kedua\n- Poin ketiga")
                  }
                  title="Daftar Poin"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock(
                      "1. Langkah pertama\n2. Langkah kedua\n3. Langkah ketiga"
                    )
                  }
                  title="Daftar Bernomor"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock(
                      "```js\n// Tulis kode di sini\nconsole.log('Halo!');\n```"
                    )
                  }
                  title="Blok Kode"
                  className="cursor-pointer rounded-lg p-1.5 hover:bg-[var(--bg-subtle)]"
                >
                  <Code className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertBlock("> Catatan penting atau kutipan materi...")
                  }
                  title="Kutipan (Quote)"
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

          {/* SWITCHER MODE TULIS / SPLIT LIVE PREVIEW / BACA */}
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("write")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                viewMode === "write"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PenLine className="h-3 w-3" />
              <span>Tulis</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                viewMode === "split"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Columns2 className="h-3 w-3" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                viewMode === "preview"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>Hasil</span>
            </button>
          </div>
        </div>

        {/* AREA KONTEN: TULIS / SPLIT / PREVIEW */}
        <div
          className={
            viewMode === "split"
              ? "grid divide-y divide-[var(--border-hairline)] lg:grid-cols-2 lg:divide-x lg:divide-y-0"
              : ""
          }
        >
          {viewMode !== "preview" && (
            <textarea
              ref={textareaRef}
              rows={22}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Mulai tulis materi pembelajaran di sini... Gunakan mode Split di kanan atas untuk melihat hasil tampilan secara langsung."
              className="min-h-[440px] w-full resize-y bg-transparent p-5 font-sans text-sm leading-7 focus:outline-none"
            />
          )}

          {viewMode !== "write" && (
            <div className="min-h-[440px] max-h-[75vh] overflow-y-auto bg-[var(--bg-surface)]/40 p-6">
              <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                Pratinjau Tampilan Peserta
              </div>
              <MarkdownRenderer
                content={value || "*Belum ada konten materi yang ditulis.*"}
              />
            </div>
          )}
        </div>

        {/* FOOTER STATUS BAR */}
        <div className="flex items-center justify-between rounded-b-2xl border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 px-4 py-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            {wordCount} kata · Estimasi baca ~{readingMinutes} menit
          </span>
          <span>Tekan Ctrl + S untuk menyimpan perubahan</span>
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