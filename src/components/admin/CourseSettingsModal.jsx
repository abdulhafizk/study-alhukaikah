import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Save,
  Plus,
  Lock,
  CreditCard,
  Image as ImageIcon,
  GraduationCap,
} from "lucide-react";
import CoverImageUploader from "./CoverImageUploader";
import { supabase } from "../../lib/supabase";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function CourseSettingsModal({
  isOpen,
  course, // null = mode Buat Kelas Baru, object = mode Edit Pengaturan Kelas
  teachers = [],
  isAdmin = true,
  currentUserId = null,
  onClose,
  onSaved,
  flash,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (course) {
      setTitle(course.title || "");
      setDescription(course.description || "");
      setLevel(course.level || "Beginner");
      setThumbnailUrl(course.thumbnail_url || "");
      setTeacherId(course.teacher_id || "");
      setIsPublished(Boolean(course.is_published));
      setIsPaid(Boolean(course.is_paid));
      setPrice(course.price ? String(course.price) : "");
      setDiscountPrice(
        course.discount_price ? String(course.discount_price) : ""
      );
      setIsPrivate(Boolean(course.is_private));
      setInviteCode(course.invite_code || "");
    } else {
      setTitle("");
      setDescription("");
      setLevel("Beginner");
      setThumbnailUrl("");
      setTeacherId(!isAdmin && currentUserId ? currentUserId : "");
      setIsPublished(true);
      setIsPaid(false);
      setPrice("");
      setDiscountPrice("");
      setIsPrivate(false);
      setInviteCode("");
    }
  }, [isOpen, course, isAdmin, currentUserId]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (isPrivate && !inviteCode.trim()) {
      flash?.("Isi kode undangan jika kelas diatur sebagai Privat.", "error");
      return;
    }

    if (isPaid && (!price || Number(price) <= 0)) {
      flash?.("Isi harga normal kelas jika kelas diatur sebagai Berbayar.", "error");
      return;
    }

    setSaving(true);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      level,
      thumbnail_url: thumbnailUrl.trim() || null,
      teacher_id: teacherId || null,
      is_published: isPublished,
      is_paid: isPaid,
      price: isPaid ? Number(price) : 0,
      discount_price: isPaid && discountPrice ? Number(discountPrice) : null,
      is_private: isPrivate,
      invite_code: isPrivate ? inviteCode.trim().toUpperCase() : null,
    };

    if (course) {
      const { error } = await supabase
        .from("courses")
        .update(payload)
        .eq("id", course.id);

      setSaving(false);
      if (error) {
        flash?.("Gagal menyimpan pengaturan kelas: " + error.message, "error");
        return;
      }
      await onSaved(course.id);
      flash?.("Pengaturan kelas berhasil diperbarui.");
      onClose();
    } else {
      const slug = `${slugify(title)}-${Math.floor(100 + Math.random() * 900)}`;
      const { data, error } = await supabase
        .from("courses")
        .insert({ ...payload, slug })
        .select()
        .single();

      setSaving(false);
      if (error) {
        flash?.("Gagal membuat kelas: " + error.message, "error");
        return;
      }
      await onSaved(data.id);
      flash?.("Kelas baru berhasil dibuat.");
      onClose();
    }
  };

  return createPortal(
    <div
      className="animate-impeccable-backdrop fixed inset-0 z-[999] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <div
        className="animate-impeccable-modal flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <h3 className="text-lg font-bold tracking-tight">
            {course ? `Pengaturan: ${course.title}` : "Buat Kelas Baru"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden text-xs"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div className="grid items-start gap-5 md:grid-cols-2">
              {/* KOLOM KIRI: INFORMASI DASAR & COVER */}
              <div className="space-y-3.5">
                <div>
                  <label className="mb-1 block font-semibold">Judul Kelas</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Mis. React Modern dari Nol"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan apa yang akan dipelajari peserta..."
                    className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold">Tingkat</label>
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 focus:border-amber-600 focus:outline-none"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">Status</label>
                    <select
                      value={isPublished ? "live" : "draft"}
                      onChange={(e) => setIsPublished(e.target.value === "live")}
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 focus:border-amber-600 focus:outline-none"
                    >
                      <option value="live">Live (Katalog)</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                {/* UPLOAD & CROP COVER KELAS */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 font-semibold">
                    <ImageIcon className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                    <span>Gambar Cover Kelas (Opsional)</span>
                  </label>
                  <CoverImageUploader
                    value={thumbnailUrl}
                    onChange={setThumbnailUrl}
                    flash={flash}
                  />
                </div>
              </div>

              {/* KOLOM KANAN: HARGA, AKSES PRIVAT & PENGAJAR */}
              <div className="space-y-3.5">
                {/* Pengaturan Harga */}
                <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4">
                  <label className="flex cursor-pointer items-center justify-between font-semibold">
                    <span className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                      <span>Kelas Berbayar (Premium)</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={isPaid}
                      onChange={(e) => setIsPaid(e.target.checked)}
                    />
                  </label>

                  {isPaid ? (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                          Harga Normal (Rp)
                        </label>
                        <input
                          type="number"
                          min={1000}
                          required
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="100000"
                          className="w-full rounded-xl border border-amber-500/40 bg-[var(--bg-canvas)] px-3 py-2 font-semibold focus:border-amber-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                          Harga Promo (Opsional)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={discountPrice}
                          onChange={(e) => setDiscountPrice(e.target.value)}
                          placeholder="85000"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 focus:border-amber-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      Aktifkan jika kelas ini memerlukan pembayaran/invoice sebelum
                      peserta dapat mengakses materi.
                    </p>
                  )}
                </div>

                {/* Pengaturan Privat */}
                <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4">
                  <label className="flex cursor-pointer items-center justify-between font-semibold">
                    <span className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                      <span>Mode Privat (Kode Undangan)</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                    />
                  </label>

                  {isPrivate ? (
                    <div className="pt-1">
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        Kode Akses Undangan
                      </label>
                      <input
                        type="text"
                        required
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        placeholder="Mis. BATCH-01"
                        className="w-full rounded-xl border border-amber-500/40 bg-[var(--bg-canvas)] px-3.5 py-2 font-bold uppercase tracking-wider focus:border-amber-600 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      Aktifkan jika hanya peserta yang memiliki kode undangan
                      khusus yang boleh mendaftar.
                    </p>
                  )}
                </div>

                {/* Pengajar / Teacher Kelas */}
                {isAdmin && (
                  <div className="space-y-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4">
                    <label className="flex items-center gap-2 font-semibold">
                      <GraduationCap className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                      <span>Pengajar / Teacher Kelas</span>
                    </label>
                    <select
                      value={teacherId}
                      onChange={(e) => setTeacherId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 focus:border-amber-600 focus:outline-none"
                    >
                      <option value="">-- Belum Ditentukan --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name || t.username} ({t.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border-hairline)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2.5 font-semibold hover:bg-[var(--bg-subtle)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2.5 font-semibold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
            >
              {course ? (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? "Menyimpan..." : "Simpan Pengaturan"}</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>{saving ? "Membuat..." : "Buat Kelas"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}