import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ImagePlus,
  ZoomIn,
  ZoomOut,
  Move,
  Check,
  X,
  Upload,
  Trash2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function CoverImageUploader({ value, onChange, flash }) {
  const fileInputRef = useRef(null);
  const imgRef = useRef(null);

  const [rawImageSrc, setRawImageSrc] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    return () => {
      if (rawImageSrc) URL.revokeObjectURL(rawImageSrc);
    };
  }, [rawImageSrc]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      flash?.("Pilih file gambar (JPG, PNG, atau WebP).", "error");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setRawImageSrc(objectUrl);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    e.target.value = "";
  };

  const handlePointerDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const handleCropAndUpload = async () => {
    const img = imgRef.current;
    if (!img) return;

    setUploading(true);
    try {
      // Render hasil crop ke Canvas rasio 16:9 (1280 x 720)
      const canvas = document.createElement("canvas");
      const targetW = 1280;
      const targetH = 720;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");

      // Ukuran viewport preview di modal adalah 480 x 270
      const previewW = 480;
      const previewH = 270;
      const scaleFactor = targetW / previewW;

      const baseScale = Math.max(
        previewW / img.naturalWidth,
        previewH / img.naturalHeight
      );
      const drawW = img.naturalWidth * baseScale * zoom * scaleFactor;
      const drawH = img.naturalHeight * baseScale * zoom * scaleFactor;
      const drawX = (targetW - drawW) / 2 + offset.x * scaleFactor;
      const drawY = (targetH - drawH) / 2 + offset.y * scaleFactor;

      ctx.fillStyle = "#0b0c0e";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.88)
      );

      const fileName = `covers/cover-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("course-media")
        .upload(fileName, blob, {
          contentType: "image/webp",
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: pub } = supabase.storage
        .from("course-media")
        .getPublicUrl(fileName);

      onChange?.(pub.publicUrl);
      setRawImageSrc(null);
      flash?.("Gambar cover berhasil disesuaikan dan diunggah.");
    } catch (err) {
      flash?.("Gagal mengunggah cover: " + err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileSelect}
        className="hidden"
      />

      {value ? (
        <div className="group relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] dark:border-[var(--border-hairline)]">
          <img
            src={value}
            alt="Preview Cover Kelas"
            className="aspect-video w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/65 opacity-0 transition group-hover:opacity-100">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-stone-950 transition hover:bg-amber-300"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Ganti & Atur Posisi</span>
            </button>
            <button
              type="button"
              onClick={() => onChange?.("")}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-5 text-center transition hover:border-amber-500/60 hover:bg-amber-500/5 dark:border-white/15"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <ImagePlus className="h-4 w-4" />
          </div>
          <span className="text-xs font-bold">
            Upload Gambar Cover Kelas
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            JPG, PNG, atau WebP · Bisa digeser & zoom agar pas 16:9
          </span>
        </button>
      )}

      {/* MODAL CROP & ATUR POSISI GAMBAR */}
      {rawImageSrc &&
        createPortal(
          <div
            className="animate-impeccable-backdrop fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => !uploading && setRawImageSrc(null)}
          >
            <div
              className="animate-impeccable-modal w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3.5">
                <div>
                  <h3 className="text-sm font-extrabold">
                    Sesuaikan Posisi Cover Kelas
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Geser gambar untuk memposisikan area fokus dan atur tingkat
                    zoom.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRawImageSrc(null)}
                  className="cursor-pointer rounded-full p-1 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Area Frame 16:9 yang Bisa Digeser */}
              <div className="mt-4 flex flex-col items-center">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className="relative h-[270px] w-full max-w-[480px] cursor-grab select-none overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-black active:cursor-grabbing"
                >
                  <img
                    ref={imgRef}
                    src={rawImageSrc}
                    alt="Crop preview"
                    draggable={false}
                    style={{
                      transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                      transformOrigin: "center center",
                    }}
                    className="h-full w-full object-cover"
                  />

                  <div className="pointer-events-none absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[10px] font-semibold text-stone-200 backdrop-blur-md">
                    <Move className="h-3 w-3 text-amber-400" />
                    <span>Seret gambar untuk menggeser posisi</span>
                  </div>
                </div>

                {/* Slider Zoom */}
                <div className="mt-4 flex w-full max-w-[480px] items-center gap-3">
                  <ZoomOut className="h-4 w-4 text-[var(--text-secondary)]" />
                  <input
                    type="range"
                    min="1"
                    max="2.6"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                  />
                  <ZoomIn className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span className="w-11 text-right font-mono text-[11px] text-[var(--text-secondary)]">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2 border-t border-white/10 pt-4 text-xs">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setRawImageSrc(null)}
                  className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleCropAndUpload}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2 font-bold text-stone-950 transition hover:bg-amber-300 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    {uploading ? "Mengunggah..." : "Terapkan & Simpan Cover"}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}