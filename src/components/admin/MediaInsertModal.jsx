import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Image as ImageIcon,
  PlaySquare,
  FileText,
  Film,
  Rss,
  Upload,
  Link2,
  X,
  Check,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

const MEDIA_CONFIG = {
  image: {
    title: "Sisipkan Gambar ke Materi",
    subtitle: "Unggah gambar dari perangkat atau tempel tautan gambar.",
    placeholder: "https://contoh.com/gambar.png",
    accept: "image/png,image/jpeg,image/webp,image/gif",
    allowUpload: true,
    icon: ImageIcon,
  },
  youtube: {
    title: "Sisipkan Video YouTube",
    subtitle: "Tempel link video YouTube yang akan ditampilkan di modul.",
    placeholder: "https://www.youtube.com/watch?v=...",
    allowUpload: false,
    icon: PlaySquare,
  },
  pdf: {
    title: "Sisipkan Dokumen PDF",
    subtitle: "Unggah file PDF materi atau tempel tautan dokumen PDF.",
    placeholder: "https://contoh.com/modul-materi.pdf",
    accept: "application/pdf",
    allowUpload: true,
    icon: FileText,
  },
  video: {
    title: "Sisipkan File Video Langsung",
    subtitle: "Tempel URL file video berformat .mp4 atau .webm.",
    placeholder: "https://contoh.com/video-materi.mp4",
    allowUpload: false,
    icon: Film,
  },
  rss: {
    title: "Sisipkan RSS Feed",
    subtitle: "Tempel URL RSS Feed (.xml) untuk disematkan ke modul.",
    placeholder: "https://contoh.com/feed.xml",
    allowUpload: false,
    icon: Rss,
  },
};

export default function MediaInsertModal({
  type, // "image" | "youtube" | "pdf" | "video" | "rss" | null
  onClose,
  onInsert,
  flash,
}) {
  const [mode, setMode] = useState("upload"); // "upload" | "url"
  const [urlInput, setUrlInput] = useState("");
  const [labelInput, setLabelInput] = useState("");
  const [uploading, setUploading] = useState(false);

  if (!type || !MEDIA_CONFIG[type]) return null;

  const cfg = MEDIA_CONFIG[type];
  const Icon = cfg.icon;
  const activeMode = cfg.allowUpload ? mode : "url";

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const folder = type === "pdf" ? "docs" : "inline";
      const filePath = `${folder}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error } = await supabase.storage
        .from("course-media")
        .upload(filePath, file, { upsert: true });

      if (error) throw error;

      const { data: pub } = supabase.storage
        .from("course-media")
        .getPublicUrl(filePath);

      onInsert?.(type, pub.publicUrl, labelInput.trim() || file.name);
      setUrlInput("");
      setLabelInput("");
      onClose?.();
    } catch (err) {
      flash?.("Gagal mengunggah file: " + err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitUrl = (e) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) return;
    onInsert?.(type, clean, labelInput.trim());
    setUrlInput("");
    setLabelInput("");
    onClose?.();
  };

  return createPortal(
    <div
      className="animate-impeccable-backdrop fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => !uploading && onClose?.()}
    >
      <div
        className="animate-impeccable-modal w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 dark:border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/15 text-amber-500">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold">{cfg.title}</h3>
              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {cfg.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Switcher Upload vs URL jika mendukung upload */}
        {cfg.allowUpload && (
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 text-xs dark:border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-bold transition ${
                activeMode === "upload"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload File</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-bold transition ${
                activeMode === "url"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Tempel URL</span>
            </button>
          </div>
        )}

        <div className="mt-4 space-y-3 text-xs">
          <div>
            <label className="mb-1.5 block font-semibold">
              Judul / Keterangan (Opsional)
            </label>
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="Misal: Diagram Alur Sistem"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
            />
          </div>

          {activeMode === "upload" ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-7 text-center transition hover:border-amber-500/60 dark:border-white/15">
              <Upload className="h-6 w-6 text-amber-500" />
              <span className="font-bold">
                {uploading
                  ? "Sedang mengunggah file..."
                  : `Pilih File ${type === "pdf" ? "PDF" : "Gambar"} dari Perangkat`}
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Otomatis tersimpan ke cloud dan disisipkan ke editor
              </span>
              <input
                type="file"
                accept={cfg.accept}
                disabled={uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          ) : (
            <form onSubmit={handleSubmitUrl} className="space-y-4">
              <div>
                <label className="mb-1.5 block font-semibold">
                  Tautan / URL *
                </label>
                <input
                  type="url"
                  required
                  autoFocus
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={cfg.placeholder}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4 dark:border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold dark:border-[var(--border-hairline)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Sisipkan ke Materi</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}