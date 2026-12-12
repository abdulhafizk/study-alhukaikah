import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";

export default function CourseCurriculumTab({ course }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
        <div>
          <h3 className="text-sm font-extrabold">
            Struktur Bab & Modul Pembelajaran
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Untuk menambah bab, mengedit teks materi, atau menyusun soal kuis,
            buka editor kurikulum.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
        >
          <span>Kelola Materi & Kuis</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {(course.chapters || []).length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)] dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
          Belum ada bab materi di kelas ini.
        </div>
      ) : (
        <div className="space-y-3">
          {course.chapters.map((chapter, idx) => (
            <div
              key={chapter.id}
              className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/30 px-5 py-3.5 dark:border-[var(--border-hairline)]">
                <h4 className="text-xs font-extrabold uppercase tracking-wider">
                  Bab {idx + 1}: {chapter.title}
                </h4>
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {chapter.lessons?.length || 0} Modul
                </span>
              </div>

              <ul className="divide-y divide-[var(--border-hairline)] dark:divide-white/10">
                {(chapter.lessons || []).map((les) => (
                  <li
                    key={les.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                      <span className="font-semibold">{les.title}</span>
                      {les.has_task && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                          Ada Tugas Praktik
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/belajar/${course.slug}/${les.slug}`}
                      className="text-[11px] font-semibold text-amber-600 hover:underline dark:text-amber-400"
                    >
                      Buka Modul →
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}