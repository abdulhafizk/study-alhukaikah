import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Award,
  Sparkles,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { downloadCourseCertificate } from "../utils/certificateGenerator";

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      if (!user?.id) return;
      setLoading(true);

      const [{ data: enrollments }, { data: progress }] = await Promise.all([
        supabase
          .from("enrollments")
          .select(
            `
            enrolled_at,
            courses (
              id, slug, title, level, description,
              chapters (
                id, order_index,
                lessons ( id, slug, title, order_index )
              )
            )
          `
          )
          .eq("user_id", user.id)
          .order("enrolled_at", { ascending: false }),
        supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("user_id", user.id)
          .eq("is_completed", true),
      ]);

      if (!isMounted) return;

      const completedSet = new Set(
        (progress || []).map((item) => item.lesson_id)
      );

      const formatted = (enrollments || [])
        .map((row) => row.courses)
        .filter(Boolean)
        .map((course) => {
          const orderedChapters = (course.chapters || []).sort(
            (a, b) => a.order_index - b.order_index
          );
          const allLessons = orderedChapters.flatMap((ch) =>
            (ch.lessons || []).sort((a, b) => a.order_index - b.order_index)
          );

          const totalLessons = allLessons.length;
          const completedCount = allLessons.filter((l) =>
            completedSet.has(l.id)
          ).length;
          const percent =
            totalLessons > 0
              ? Math.round((completedCount / totalLessons) * 100)
              : 0;

          const nextLesson =
            allLessons.find((l) => !completedSet.has(l.id)) ||
            allLessons[0] ||
            null;

          return {
            ...course,
            totalLessons,
            completedCount,
            percent,
            nextLesson,
          };
        });

      setEnrolledCourses(formatted);
      setLoading(false);
    };

    loadDashboard();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const completedCoursesCount = enrolledCourses.filter(
    (c) => c.totalLessons > 0 && c.percent === 100
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Header Profil & Statistik Singkat */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-9">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Dashboard Belajar</span>
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Halo, {profile?.full_name || "Peserta"}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Pantau progres modul yang sedang kamu pelajari dan lanjutkan
              latihanmu.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-3 text-center">
              <p className="text-lg font-bold">{enrolledCourses.length}</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Kelas Diikuti
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-3 text-center">
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {completedCoursesCount}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Kelas Tamat
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Progres Kelas */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
            Progres Belajar Saya
          </h2>
          <Link
            to="/"
            className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
          >
            + Jelajahi Katalog Kelas
          </Link>
        </div>

        {loading ? (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : enrolledCourses.length === 0 ? (
          <div className="mt-5 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
            <BookOpen className="mx-auto h-7 w-7 text-amber-700 dark:text-amber-400" />
            <p className="mt-3 text-sm font-bold">
              Kamu belum mengambil kelas apa pun
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Pilih kelas dari katalog untuk mulai belajar dan melacak
              progresmu.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
            >
              <span>Lihat Katalog Kelas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {enrolledCourses.map((course) => {
              const isFinished =
                course.totalLessons > 0 && course.percent === 100;

              return (
                <article
                  key={course.id}
                  className="flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 transition hover:border-amber-600/45"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-semibold">
                        {course.level}
                      </span>

                      {isFinished && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadCourseCertificate({
                                studentName: profile?.full_name || user?.email,
                                courseTitle: course.title,
                                courseLevel: course.level,
                                certificateId: `ALH-${course.id.slice(0, 6).toUpperCase()}-${user.id.slice(0, 4).toUpperCase()}`,
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <Award className="h-3.5 w-3.5" />
                            <span>Unduh Sertifikat PDF</span>
                          </button>
                        )}
                    </div>

                    <h3 className="mt-3 text-lg font-bold tracking-tight">
                      <Link
                        to={`/kelas/${course.slug}`}
                        className="hover:text-amber-700 dark:hover:text-amber-400"
                      >
                        {course.title}
                      </Link>
                    </h3>

                    {/* Progress Bar */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">
                          {course.completedCount} dari {course.totalLessons}{" "}
                          modul selesai
                        </span>
                        <span className="font-bold">{course.percent}%</span>
                      </div>

                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFinished
                              ? "bg-emerald-500"
                              : "bg-amber-600 dark:bg-amber-400"
                          }`}
                          style={{ width: `${course.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
                    <Link
                      to={`/kelas/${course.slug}`}
                      className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Lihat Silabus
                    </Link>

                    {course.nextLesson && (
                      <Link
                        to={`/belajar/${course.slug}/${course.nextLesson.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-400 dark:text-stone-950"
                      >
                        {isFinished ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Ulangi Materi</span>
                          </>
                        ) : (
                          <>
                            <span>Lanjutkan Belajar</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}