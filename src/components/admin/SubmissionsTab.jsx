import { useState } from "react";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function SubmissionsTab({
  submissions,
  onRefreshSubmissions,
  flash,
}) {
  const [feedbackDrafts, setFeedbackDrafts] = useState({});

  const handleReviewSubmission = async (subId, newStatus) => {
    const feedback = feedbackDrafts[subId] ?? "";
    const { error } = await supabase
      .from("submissions")
      .update({ status: newStatus, feedback })
      .eq("id", subId);

    if (!error) {
      await onRefreshSubmissions();
      flash("Ulasan tugas peserta tersimpan.");
    }
  };

  if (submissions.length === 0) {
    return (
      <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
        Belum ada tugas proyek yang dikumpulkan peserta.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {submissions.map((sub) => (
        <div
          key={sub.id}
          className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold">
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

            <a
              href={sub.repo_or_demo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold hover:border-amber-600"
            >
              <span>Buka Link Karya</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row">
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
              onClick={() => handleReviewSubmission(sub.id, "reviewed")}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Tandai Lulus / Reviewed</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}