import { Link } from "react-router-dom";
import { BookOpen, Layers, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { formatRupiah, getEffectiveCoursePrice } from "../../utils/billing";

const LEVEL_STYLES = {
  Beginner: "border-sky-500/25 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  Intermediate:
    "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Advanced:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

export default function CourseCard({ course, isEnrolled = false }) {
  const chaptersCount = course.chapters?.length || 0;
  const lessonsCount = (course.chapters || []).reduce(
    (sum, ch) => sum + (ch.lessons?.length || 0),
    0
  );
  const effectivePrice = getEffectiveCoursePrice(course);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-1 hover:border-amber-600/45">
      <div>
        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
          {course.thumbnail_url ? (
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950 p-5 text-white">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300/90">
                Modul Pemrograman
              </span>
              <p className="font-editorial line-clamp-2 text-2xl italic leading-snug text-stone-100">
                {course.title}
              </p>
            </div>
          )}

          <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
                LEVEL_STYLES[course.level] ||
                "border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 text-[var(--text-primary)]"
              }`}
            >
              {course.level}
            </span>

            {isEnrolled && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
                <CheckCircle2 className="h-3 w-3" />
                <span>Terdaftar</span>
              </span>
            )}
          </div>
        </div>

        <div className="p-6">
          <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)] transition-colors group-hover:text-amber-700 dark:group-hover:text-amber-400">
            <Link to={`/kelas/${course.slug}`}>{course.title}</Link>
          </h3>

          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13px]">
            {course.description ||
              "Kurikulum terstruktur dengan materi bacaan, contoh kode, dan latihan praktik."}
          </p>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-sm font-extrabold text-[var(--text-primary)]">
            {isEnrolled ? "Akses Aktif" : formatRupiah(effectivePrice)}
          </span>
          {!isEnrolled &&
            course.is_paid &&
            course.discount_price > 0 &&
            course.discount_price < course.price && (
              <span className="text-xs text-[var(--text-secondary)] line-through">
                {formatRupiah(course.price)}
              </span>
            )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span>{chaptersCount} Bab</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span>{lessonsCount} Modul</span>
            </span>
          </div>

          <Link
            to={`/kelas/${course.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] transition-colors hover:text-amber-700 dark:hover:text-amber-400"
          >
            <span>{isEnrolled ? "Lanjut" : "Lihat Silabus"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}