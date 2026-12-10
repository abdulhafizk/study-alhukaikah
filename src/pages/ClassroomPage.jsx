import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  FileCode2,
  Lock,
  Send,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import MarkdownRenderer from "../components/MarkdownRenderer";
import LessonQuizBox from "../components/course/LessonQuizBox";

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function ClassroomPage() {
  const { slug, modul } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isStaff } = useAuth();

  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  // Status kelulusan kuis modul saat ini (true jika tidak ada kuis atau skor >= 70%)
  const [quizPassed, setQuizPassed] = useState(true);

  // State Tugas Praktik
  const [submission, setSubmission] = useState(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [taskNotes, setTaskNotes] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadClassroom = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("courses")
        .select(
          `
          id, slug, title, is_paid, is_private,
          chapters (
            id, title, order_index,
            lessons (
              id, slug, title, content_md, video_url, order_index, has_task, task_instruction, is_free_preview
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
        const [{ data: prog }, { data: enroll }] = await Promise.all([
          supabase
            .from("lesson_progress")
            .select("lesson_id")
            .eq("user_id", user.id)
            .eq("is_completed", true),
          supabase
            .from("enrollments")
            .select("id")
            .eq("user_id", user.id)
            .eq("course_id", data.id)
            .maybeSingle(),
        ]);

        if (isMounted) {
          setCompletedIds(new Set((prog || []).map((p) => p.lesson_id)));
          setIsEnrolled(Boolean(enroll));
        }
      } else {
        setCompletedIds(new Set());
        setIsEnrolled(false);
      }

      if (isMounted) setLoading(false);
    };

    loadClassroom();
    return () => {
      isMounted = false;
    };
  }, [slug, user?.id]);

  const allLessons = course ? course.chapters.flatMap((ch) => ch.lessons) : [];
  const currentIndex = allLessons.findIndex((les) => les.slug === modul);
  const currentLesson =
    currentIndex >= 0 ? allLessons[currentIndex] : allLessons[0] || null;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  // Muat status submission jika modul saat ini punya tugas
  useEffect(() => {
    let isMounted = true;
    const loadSubmission = async () => {
      if (!user?.id || !currentLesson?.id || !currentLesson?.has_task) {
        setSubmission(null);
        setRepoUrl("");
        setTaskNotes("");
        return;
      }

      const { data } = await supabase
        .from("submissions")
        .select("*")
        .eq("user_id", user.id)
        .eq("lesson_id", currentLesson.id)
        .maybeSingle();

      if (!isMounted) return;
      setSubmission(data || null);
      setRepoUrl(data?.repo_or_demo_url || "");
      setTaskNotes(data?.notes || "");
    };

    loadSubmission();
    return () => {
      isMounted = false;
    };
  }, [user?.id, currentLesson?.id, currentLesson?.has_task]);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-[var(--text-secondary)]">
        Menyiapkan ruang belajar...
      </div>
    );
  }

  if (!course || !currentLesson) {
    return (
      <div className="p-12 text-center text-xs">
        Materi tidak ditemukan.{" "}
        <Link to="/" className="font-semibold text-amber-700 underline">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  // Proteksi: harus terdaftar (atau admin/teacher) kecuali modul bertanda Pratinjau Gratis
  const canAccessCurrentLesson =
    currentLesson.is_free_preview ||
    (isAuthenticated && (isEnrolled || isAdmin || isStaff));

  if (!canAccessCurrentLesson) {
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-amber-700 dark:text-amber-400">
          <Lock className="h-5 w-5" />
        </div>
        <p className="text-sm font-bold">
          {!isAuthenticated
            ? "Masuk untuk membuka materi kelas"
            : course.is_paid
              ? "Modul ini khusus peserta kelas berbayar"
              : "Kamu belum terdaftar di kelas ini"}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {!isAuthenticated
            ? "Silakan masuk ke akunmu terlebih dahulu untuk melanjutkan belajar."
            : "Selesaikan pendaftaran atau pembayaran kelas melalui halaman silabus untuk membuka seluruh bab & modul."}
        </p>
        <Link
          to={!isAuthenticated ? "/login" : `/kelas/${course.slug}`}
          state={{ from: `/belajar/${course.slug}/${currentLesson.slug}` }}
          className="mt-5 inline-block rounded-full bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
        >
          {!isAuthenticated ? "Masuk Sekarang" : "Ke Halaman Pendaftaran Kelas"}
        </Link>
      </div>
    );
  }

  const isCompleted = completedIds.has(currentLesson.id);
  const embedUrl = getYoutubeEmbedUrl(currentLesson.video_url);
  const canCompleteLesson = isCompleted || quizPassed;

  const handleMarkCompleteAndNext = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    if (!canCompleteLesson) {
      alert(
        "Selesaikan kuis evaluasi modul ini dengan skor minimal 70% terlebih dahulu."
      );
      return;
    }

    setMarking(true);
    const { error } = await supabase.from("lesson_progress").upsert(
      {
        user_id: user.id,
        lesson_id: currentLesson.id,
        is_completed: true,
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" }
    );
    setMarking(false);

    if (!error) {
      setCompletedIds((prev) => new Set([...prev, currentLesson.id]));
      if (nextLesson) {
        navigate(`/belajar/${course.slug}/${nextLesson.slug}`);
      } else {
        navigate("/dashboard");
      }
    }
  };

  const handleSubmitTask = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !repoUrl.trim()) return;

    setSubmittingTask(true);
    const { data, error } = await supabase
      .from("submissions")
      .upsert(
        {
          user_id: user.id,
          lesson_id: currentLesson.id,
          repo_or_demo_url: repoUrl.trim(),
          notes: taskNotes.trim() || null,
          status: "pending",
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "user_id,lesson_id" }
      )
      .select()
      .single();

    setSubmittingTask(false);
    if (error) {
      alert("Gagal mengirim tugas: " + error.message);
      return;
    }
    setSubmission(data);
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:px-8 lg:grid-cols-12">
      {/* SIDEBAR KURIKULUM */}
      <aside className="lg:col-span-4 xl:col-span-3">
        <div className="sticky top-20 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Link
            to={`/kelas/${course.slug}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Silabus Kelas</span>
          </Link>

          <h2 className="mt-2 text-sm font-bold leading-snug">{course.title}</h2>

          <div className="mt-5 max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            {course.chapters.map((ch, idx) => (
              <div key={ch.id}>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Bab {idx + 1} · {ch.title}
                </p>
                <ul className="mt-2 space-y-1">
                  {ch.lessons.map((les) => {
                    const active = les.id === currentLesson.id;
                    const done = completedIds.has(les.id);
                    const unlocked =
                      les.is_free_preview ||
                      (isAuthenticated && (isEnrolled || isAdmin || isStaff));

                    return (
                      <li key={les.id}>
                        {unlocked ? (
                          <Link
                            to={`/belajar/${course.slug}/${les.slug}`}
                            className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs transition ${
                              active
                                ? "bg-amber-500/15 font-semibold text-amber-800 dark:text-amber-300"
                                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{les.title}</span>
                          </Link>
                        ) : (
                          <div className="flex items-start gap-2 rounded-xl px-3 py-2 text-xs text-[var(--text-secondary)] opacity-60">
                            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{les.title}</span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* AREA UTAMA MATERI */}
      <div className="space-y-6 lg:col-span-8 xl:col-span-9">
        <article className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10">
          <div className="border-b border-[var(--border-hairline)] pb-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
              Modul {currentIndex + 1} dari {allLessons.length}
            </span>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              {currentLesson.title}
            </h1>
          </div>

          {embedUrl && (
            <div className="mt-6 aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-black">
              <iframe
                src={embedUrl}
                title={currentLesson.title}
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}

          <div className="mt-6 leading-relaxed">
            <MarkdownRenderer
              content={currentLesson.content_md || "*Materi sedang disusun.*"}
            />
          </div>
        </article>

        {/* Kuis Evaluasi Modul (Otomatis muncul jika modul memiliki soal kuis) */}
        <LessonQuizBox
          lessonId={currentLesson.id}
          onPassed={(passed) => setQuizPassed(passed)}
        />

        {/* Form Tugas Praktik (Jika Modul Memiliki Tugas) */}
        {currentLesson.has_task && (
          <section className="rounded-3xl border border-amber-500/35 bg-[var(--bg-surface)] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <h2 className="text-xs font-bold uppercase tracking-[0.18em]">
                  Tugas Praktik Modul Ini
                </h2>
              </div>

              {submission && (
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                    submission.status === "reviewed"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {submission.status === "reviewed"
                    ? "Sudah Direview Pengajar"
                    : "Menunggu Review"}
                </span>
              )}
            </div>

            {currentLesson.task_instruction && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {currentLesson.task_instruction}
              </p>
            )}

            {submission?.feedback && (
              <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                <p className="font-bold text-emerald-800 dark:text-emerald-300">
                  Feedback Pengajar:
                </p>
                <p className="mt-1 text-[var(--text-primary)]">
                  {submission.feedback}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmitTask} className="mt-5 space-y-3">
              <input
                type="url"
                required
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="Link GitHub Repo atau Live Demo (https://...)"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs focus:border-amber-600 focus:outline-none"
              />
              <input
                type="text"
                value={taskNotes}
                onChange={(e) => setTaskNotes(e.target.value)}
                placeholder="Catatan singkat untuk pengajar (opsional)"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs focus:border-amber-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingTask}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-400 dark:text-stone-950"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {submittingTask
                    ? "Mengirim..."
                    : submission
                      ? "Perbarui Pengumpulan Tugas"
                      : "Kumpulkan Tugas"}
                </span>
              </button>
            </form>
          </section>
        )}

        {/* Navigasi Prev / Tandai Selesai & Next */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          {prevLesson ? (
            <Link
              to={`/belajar/${course.slug}/${prevLesson.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold transition hover:border-amber-600/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Sebelumnya</span>
            </Link>
          ) : (
            <div />
          )}

          <button
            type="button"
            disabled={marking || !canCompleteLesson}
            onClick={handleMarkCompleteAndNext}
            title={
              !canCompleteLesson
                ? "Lulus kuis evaluasi modul (skor minimal 70%) terlebih dahulu"
                : undefined
            }
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {marking
                ? "Menyimpan..."
                : !canCompleteLesson
                  ? "Lulus Kuis Dulu untuk Lanjut"
                  : isCompleted
                    ? nextLesson
                      ? "Sudah Selesai · Lanjut Modul Berikutnya"
                      : "Selesai · Ke Dashboard"
                    : nextLesson
                      ? "Tandai Selesai & Lanjut"
                      : "Tandai Selesai & Selesaikan Kelas"}
            </span>
            {nextLesson && canCompleteLesson && (
              <ArrowRight className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}