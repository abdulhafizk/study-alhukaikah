import { createPortal } from "react-dom";
import { AlertTriangle, Trash2, UserMinus, X } from "lucide-react";

export default function ConfirmDialog({
  open,
  title = "Konfirmasi Tindakan",
  description,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "danger", // "danger" | "warning"
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const isDanger = variant === "danger";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="animate-impeccable-backdrop fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => !loading && onCancel?.()}
    >
      <div
        className="animate-impeccable-modal w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                isDanger
                  ? "border-rose-500/30 bg-rose-500/15 text-rose-500"
                  : "border-amber-500/30 bg-amber-500/15 text-amber-500"
              }`}
            >
              {isDanger ? (
                <UserMinus className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>

            <div>
              <h3
                id="confirm-dialog-title"
                className="text-base font-extrabold tracking-tight"
              >
                {title}
              </h3>
              {description && (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {description}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Tutup dialog"
            className="cursor-pointer rounded-full p-1 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] pt-4 text-xs dark:border-[var(--border-hairline)]">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-40 dark:border-[var(--border-hairline)]"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 font-bold text-white transition disabled:opacity-50 ${
              isDanger
                ? "bg-rose-600 shadow-sm hover:bg-rose-500"
                : "bg-amber-600 shadow-sm hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
            }`}
          >
            {isDanger && <Trash2 className="h-3.5 w-3.5" />}
            <span>{loading ? "Memproses..." : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}