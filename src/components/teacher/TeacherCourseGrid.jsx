import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Layers,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";

export default function TeacherCourseGrid({
  myCourses,
  enrollments,
  submissions,
  loadingPage,
  isAdmin,
  onOpenCourseRoom,
}) {
  return (
    <div className="space-y-6">
      {/* Header Ringkas */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-center dark:border-[var(--border-hairline)]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
            <GraduationCap className="h-4 w-4" />
            <span>Ruang Pengajar</span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Kelas yang Kamu Ampu ({myCourses.length})
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Pilih salah satu kelas di bawah untuk mengirim pengumuman, menilai
            tugas siswa, atau memantau progres peserta.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold transition hover:border-amber-500 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
        >
          <ShieldCheck className="h-4 w-4 text-amber-500" />
          <span>
            {isAdmin ? "Studio Admin & Kurikulum" : "Edit Materi & Kuis"}
          </span>
        </Link>
      </div>

      {loadingPage ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      ) : myCourses.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-14 text-center dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
          <BookOpen className="mx-auto h-9 w-9 text-amber-500 opacity-75" />
          <p className="mt-3 text-base font-bold">
            Belum ada kelas yang ditugaskan
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
            Kamu belum terdaftar sebagai pengajar pada kelas maupun paket kode
            referral mana pun.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {myCourses.map((course) => {
            const totalChapters = course.chapters?.length || 0;
            const totalLessons = (course.chapters || []).reduce(
              (acc, ch) => acc + (ch.lessons?.length || 0),
              0
            );
            const studentCount = new Set(
              enrollments
                .filter((e) => e.course_id === course.id)
                .map((e) => e.user_id)
            ).size;
            const pendingCount = submissions.filter(
              (s) =>
                s.lessons?.chapters?.courses?.id === course.id &&
                s.status !== "reviewed"
            ).length;

            return (
              <article
                key={course.id}
                onClick={() => onOpenCourseRoom(course.id, "forum")}
                className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-xl dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
              >
                <div>
                  {/* Banner Cover Kelas */}
                  <div className="relative h-36 bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950/60">
                    {course.thumbnail_url ? (
                      <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <BookOpen className="h-9 w-9 text-amber-400/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                    {/* Badge Level & Kode Referral */}
                    <div className="absolute left-3.5 right-3.5 top-3 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-full bg-stone-950/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-md">
                        {course.level}
                      </span>

                      {course.linkedPackages?.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-stone-950/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300 backdrop-blur-md">
                          <Ticket className="h-2.5 w-2.5" />
                          <span>{course.linkedPackages[0].code}</span>
                        </span>
                      )}
                    </div>

                    {/* Judul Kelas di atas Banner */}
                    <div className="absolute bottom-3 left-4 right-4">
                      <h2 className="line-clamp-2 text-base font-extrabold leading-snug text-white">
                        {course.title}
                      </h2>
                    </div>
                  </div>

                  {/* Status Tugas & Info Singkat */}
                  <div className="p-5">
                    {pendingCount > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCourseRoom(course.id, "tugas");
                        }}
                        className="inline-flex w-full cursor-pointer items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <span>{pendingCount} Tugas Perlu Dinilai</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <div className="inline-flex w-full items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Semua tugas sudah dinilai</span>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Users className="h-3.5 w-3.5 text-amber-500" />
                        <span>{studentCount} Peserta</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Layers className="h-3.5 w-3.5 text-amber-500" />
                        <span>
                          {totalChapters} Bab · {totalLessons} Modul
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[var(--border-hairline)] px-5 py-3.5 dark:border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                    <span>Masuk ke Ruang Kelas</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}