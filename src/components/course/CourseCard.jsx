import { Link } from "react-router-dom";
import {
  Layers,
  BookOpen,
  ArrowUpRight,
  Lock,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import { formatRupiah, getEffectiveCoursePrice } from "../../utils/billing";

export default function CourseCard({ course, isEnrolled = false }) {
  const totalChapters = course.chapters?.length || 0;
  const totalLessons = (course.chapters || []).reduce(
    (acc, ch) => acc + (ch.lessons?.length || 0),
    0
  );

  const effectivePrice = getEffectiveCoursePrice(course);
  const isPaidCourse = course.is_paid && effectivePrice > 0;
  const hasDiscount =
    isPaidCourse &&
    course.discount_price &&
    Number(course.discount_price) < Number(course.price);

  return (
    <Link
      to={`/kelas/${course.slug}`}
      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[0_8px_22px_rgba(55,45,32,0.04)] transition duration-200 hover:-translate-y-1 hover:border-orange-600/55 hover:shadow-[0_16px_32px_rgba(55,45,32,0.1)] dark:hover:border-amber-400/50"
    >
      <div>
        {/* Cover / Banner Kartu */}
        <div className="relative h-44 w-full overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
          {course.thumbnail_url ? (
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#17212b] p-5">
              <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full border-[16px] border-amber-400/20" />
              <div className="absolute -bottom-14 -left-8 h-28 w-28 rounded-full border-[12px] border-orange-400/15" />
              {/* Baris Badge Atas agar tidak saling bertabrakan */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sky-400/30 bg-sky-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                  {course.level || "Beginner"}
                </span>
                {course.is_private && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                    <Lock className="h-2.5 w-2.5" />
                    <span>Privat</span>
                  </span>
                )}
              </div>

              <p className="relative font-display line-clamp-2 text-lg font-bold leading-snug tracking-tight text-stone-100">
                {course.title}
              </p>
            </div>
          )}

          {/* Badge jika memakai thumbnail gambar */}
          {course.thumbnail_url && (
            <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-stone-950/85 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 backdrop-blur-md">
                {course.level || "Beginner"}
              </span>
              {course.is_private && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 backdrop-blur-md">
                  <Lock className="h-2.5 w-2.5" />
                  <span>Privat</span>
                </span>
              )}
            </div>
          )}

          {isEnrolled && (
            <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
              <CheckCircle2 className="h-3 w-3" />
              <span>Terdaftar</span>
            </span>
          )}
        </div>

        {/* Konten Teks Kartu */}
        <div className="p-5">
          <h3 className="line-clamp-2 text-base font-bold leading-snug tracking-tight text-amber-800 transition group-hover:text-amber-700 dark:text-amber-300 dark:group-hover:text-amber-200">
            {course.title}
          </h3>

          {/* Info Teacher / Pengajar */}
          {course.teacher?.full_name && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
              <span className="truncate">
                Pengajar:{" "}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {course.teacher.full_name}
                </strong>
              </span>
            </div>
          )}

          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {course.description ||
              "Materi terstruktur dengan contoh kode dan latihan praktik."}
          </p>

          {/* Harga */}
          <div className="mt-4 flex items-baseline gap-2 tabular-nums">
            <span className="text-sm font-extrabold text-[var(--text-primary)]">
              {isPaidCourse ? formatRupiah(effectivePrice) : "Gratis"}
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-[var(--text-secondary)] line-through">
                {formatRupiah(course.price)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Kartu */}
      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-5 py-3.5 text-xs">
        <div className="flex items-center gap-3 tabular-nums text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>{totalChapters} Bab</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>{totalLessons} Modul</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] group-hover:text-amber-600 dark:group-hover:text-amber-400">
          <span>Lihat Silabus</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
