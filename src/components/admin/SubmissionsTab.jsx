import { useState } from "react";
import { CheckCircle2, ExternalLink, Paperclip } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function SubmissionsTab({
  submissions,
  onRefreshSubmissions,
  flash,
}) {
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [scoreDrafts, setScoreDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const handleReviewSubmission = async (sub, newStatus) => {
    setSavingId(sub.id);
    const feedback = feedbackDrafts[sub.id] ?? sub.feedback ?? "";
    const rawScore = scoreDrafts[sub.id] ?? sub.score ?? "";

    let parsedScore = null;
    if (rawScore !== "" && rawScore !== null && rawScore !== undefined) {
      const num = Number(rawScore);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        setSavingId(null);
        alert("Nilai tugas harus berupa angka antara 0 sampai 100.");
        return;
      }
      parsedScore = Math.round(num);
    }

    const { error } = await supabase
      .from("submissions")
      .update({
        status: newStatus,
        feedback: feedback.trim() || null,
        score: parsedScore,
      })
      .eq("id", sub.id);

    setSavingId(null);
    if (error) {
      alert("Gagal menyimpan penilaian tugas: " + error.message);
      return;
    }

    await onRefreshSubmissions();
    flash("Penilaian dan ulasan tugas peserta tersimpan.");
  };

  if (submissions.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
        Belum ada tugas proyek yang dikumpulkan peserta.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {submissions.map((sub) => {
        const currentScoreVal =
          scoreDrafts[sub.id] !== undefined
            ? scoreDrafts[sub.id]
            : (sub.score ?? "");

        return (
          <div
            key={sub.id}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      sub.status === "reviewed"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {sub.status === "reviewed"
                      ? "Sudah Dinilai"
                      : "Menunggu Review"}
                  </span>

                  {sub.score !== null && sub.score !== undefined && (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                      Nilai: {sub.score}/100
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs font-bold">
                  {sub.profiles?.full_name || "Peserta"} ·{" "}
                  <span className="text-amber-700 dark:text-amber-400">
                    {sub.lessons?.title}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Kelas: {sub.lessons?.chapters?.courses?.title}
                </p>
                {sub.notes && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    Catatan peserta: “{sub.notes}”
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sub.repo_or_demo_url && (
                  <a
                    href={sub.repo_or_demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold hover:border-amber-600"
                  >
                    <span>Buka Link Karya</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                {sub.file_url && (
                  <a
                    href={sub.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span className="max-w-[180px] truncate">
                      {sub.file_name || "Lihat File Tugas"}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 sm:w-36">
                <label className="shrink-0 text-[11px] font-bold text-[var(--text-secondary)]">
                  Nilai:
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={currentScoreVal}
                  onChange={(e) =>
                    setScoreDrafts((prev) => ({
                      ...prev,
                      [sub.id]: e.target.value,
                    }))
                  }
                  placeholder="0-100"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-center text-xs font-bold focus:border-amber-600 focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={feedbackDrafts[sub.id] ?? sub.feedback ?? ""}
                onChange={(e) =>
                  setFeedbackDrafts((prev) => ({
                    ...prev,
                    [sub.id]: e.target.value,
                  }))
                }
                placeholder="Tulis feedback atau catatan review untuk peserta..."
                className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />

              <button
                type="button"
                disabled={savingId === sub.id}
                onClick={() => handleReviewSubmission(sub, "reviewed")}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {savingId === sub.id
                    ? "Menyimpan..."
                    : sub.status === "reviewed"
                      ? "Perbarui Nilai & Review"
                      : "Simpan Nilai & Luluskan"}
                </span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}