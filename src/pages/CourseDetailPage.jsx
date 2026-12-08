import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCode2,
  Layers,
  Lock,
  PlayCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";

export default function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadDetail = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("courses")
        .select(
          `
          id, slug, title, description, level, thumbnail_url, is_published,
          chapters (
            id, title, order_index,
            lessons (
              id, slug, title, order_index, has_task, is_free_preview, video_url
            )
          )
        `
        )
        .eq("slug", slug)
        .single();

      if (!isMounted) return;

      if (error || !data) {
        setCourse(null);
        setLoading(false);
        return;
      }

      const normalized = {
        ...data,
        chapters: (data.chapters || [])
          .sort((a, b) => a.order_index - b.order_index)
          .map((ch) => ({
            ...ch,
            lessons: (ch.lessons || []).sort(
              (a, b) => a.order_index - b.order_index
            ),
          })),
      };
      setCourse(normalized);

      if (user?.id) {
        const [{ data: enroll }, { data: progress }] = await Promise.all([
          supabase
            .from("enrollments")
            .select("id")
            .eq("user_id", user.id)
            .eq("course_id", data.id)
            .maybeSingle(),
          supabase
            .from("lesson_progress")
            .select("lesson_id")
            .eq("user_id", user.id)
            .eq("is_completed", true),
        ]);

        if (isMounted) {
          setIsEnrolled(Boolean(enroll));
          setCompletedIds(
            new Set((progress || []).map((item) => item.lesson_id))
          );
        }
      } else {
        setIsEnrolled(false);
        setCompletedIds(new Set());
      }

      if (isMounted) setLoading(false);
    };

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [slug, user?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 text-center text-xs text-[var(--text-secondary)]">
        Memuat silabus kelas...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 text-center">
        <p className="text-sm font-semibold">Kelas tidak ditemukan.</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Katalog</span>
        </Link>
      </div>
    );
  }

  const allLessons = course.chapters.flatMap((ch) => ch.lessons);
  const firstLesson = allLessons[0];
  const nextUncompletedLesson =
    allLessons.find((les) => !completedIds.has(les.id)) || firstLesson;

  const handleStartCourse = async () => {
    if (!firstLesson) return;

    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/kelas/${course.slug}` } });
      return;
    }

    if (!isEnrolled) {
      setEnrolling(true);
      const { error } = await supabase.from("enrollments").insert({
        user_id: user.id,
        course_id: course.id,
      });
      setEnrolling(false);

      if (error && error.code !== "23505") {
        alert("Gagal mendaftar kelas: " + error.message);
        return;
      }
      setIsEnrolled(true);
    }

    const targetLesson = nextUncompletedLesson || firstLesson;
    navigate(`/belajar/${course.slug}/${targetLesson.slug}`);
  };

  return (
    <article className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-5">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold transition hover:-translate-x-0.5 hover:border-amber-600/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Katalog</span>
        </Link>

        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
          Silabus · {course.level}
        </span>
      </div>

      {/* Header Silabus */}
      <header className="mt-8 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {course.title}
            </h1>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              {course.description ||
                "Kurikulum terstruktur dengan materi bacaan, contoh kode, dan latihan praktik."}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span>{course.chapters.length} Bab</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span>{allLessons.length} Modul Materi</span>
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              disabled={!firstLesson || enrolling}
              onClick={handleStartCourse}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-amber-700 px-6 py-3 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
            >
              <span>
                {!firstLesson
                  ? "Materi Belum Tersedia"
                  : enrolling
                    ? "Mendaftarkan..."
                    : isEnrolled
                      ? "Lanjutkan Belajar"
                      : isAuthenticated
                        ? "Daftar & Mulai Belajar"
                        : "Masuk untuk Mulai Belajar"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Daftar Bab & Modul */}
      <section className="mt-8 space-y-5">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
          Struktur Kurikulum
        </h2>

        {course.chapters.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
            Belum ada bab yang ditambahkan pada kelas ini.
          </div>
        ) : (
          course.chapters.map((chapter, chIdx) => (
            <div
              key={chapter.id}
              className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-6 py-4">
                <p className="text-xs font-bold sm:text-sm">
                  {String(chIdx + 1).padStart(2, "0")}. {chapter.title}
                </p>
              </div>

              <ul className="divide-y divide-[var(--border-hairline)]">
                {chapter.lessons.map((lesson) => {
                  const done = completedIds.has(lesson.id);
                  const canOpen = isEnrolled || lesson.is_free_preview;

                  return (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between gap-4 px-6 py-3.5 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : canOpen ? (
                          <PlayCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                        )}

                        {canOpen ? (
                          <Link
                            to={`/belajar/${course.slug}/${lesson.slug}`}
                            className="font-medium hover:text-amber-700 dark:hover:text-amber-400"
                          >
                            {lesson.title}
                          </Link>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {lesson.title}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {lesson.has_task && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                            <FileCode2 className="h-3 w-3" />
                            <span>Praktik</span>
                          </span>
                        )}
                        {lesson.is_free_preview && !isEnrolled && (
                          <Link
                            to={`/belajar/${course.slug}/${lesson.slug}`}
                            className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300"
                          >
                            Pratinjau Gratis
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>
    </article>
  );
}