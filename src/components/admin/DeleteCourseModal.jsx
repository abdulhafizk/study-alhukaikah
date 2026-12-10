import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";

export default function DeleteCourseModal({
  course,
  studentCount,
  deleting,
  onClose,
  onConfirm,
}) {
  const [confirmText, setConfirmText] = useState("");

  if (!course) return null;

  const isMatched = confirmText.trim() === course.title.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isMatched || deleting) return;
    onConfirm(course);
  };

  return (
    <div
      className="animate-impeccable-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !deleting && onClose()}
    >
      <div
        className="animate-impeccable-modal w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-500/15 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold">Hapus Kelas Permanen?</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Tindakan ini akan menghapus kelas{" "}
              <strong className="text-[var(--text-primary)]">
                {course.title}
              </strong>{" "}
              beserta <strong>{course.chapters?.length || 0} bab</strong>,
              seluruh modul materi, kuis, dan{" "}
              <strong>{studentCount} pendaftaran peserta</strong>. Data yang
              dihapus tidak dapat dikembalikan.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
              Ketik judul kelas{" "}
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {course.title}
              </span>{" "}
              untuk konfirmasi:
            </label>
            <input
              type="text"
              autoFocus
              required
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={course.title}
              className="mt-2 w-full rounded-xl border border-red-500/40 bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-red-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={deleting || !isMatched}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {deleting ? "Menghapus..." : "Hapus Kelas Permanen"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}