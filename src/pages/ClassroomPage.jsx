import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Download,
  Eye,
  FileCode2,
  Lock,
  Paperclip,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import MarkdownRenderer from "../components/MarkdownRenderer";
import LessonQuizBox from "../components/course/LessonQuizBox";

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function ClassroomPage() {
  const { slug, modul } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isStaff } = useAuth();
  const isTeacherPreview = Boolean(isStaff || isAdmin);

  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  // Status kelulusan kuis modul saat ini
  const [quizPassed, setQuizPassed] = useState(true);

  // State Tugas Praktik (Link + Upload File)
  const [submission, setSubmission] = useState(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [submissionFileUrl, setSubmissionFileUrl] = useState("");
  const [submissionFileName, setSubmissionFileName] = useState("");
  const [uploadingTaskFile, setUploadingTaskFile] = useState(false);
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
              id, slug, title, content_md, video_url, thumbnail_url, attachment_url, attachment_name, min_quiz_score, order_index, has_task, task_instruction, task_submission_type, is_free_preview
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

      if (user?.id && !isTeacherPreview) {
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
  }, [slug, user?.id, isTeacherPreview]);

  const allLessons = course ? course.chapters.flatMap((ch) => ch.lessons) : [];
  const currentIndex = allLessons.findIndex((les) => les.slug === modul);
  const currentLesson =
    currentIndex >= 0 ? allLessons[currentIndex] : allLessons[0] || null;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  // Muat status submission jika modul saat ini punya tugas (hanya untuk siswa)
  useEffect(() => {
    let isMounted = true;
    const loadSubmission = async () => {
      if (
        !user?.id ||
        isTeacherPreview ||
        !currentLesson?.id ||
        !currentLesson?.has_task
      ) {
        setSubmission(null);
        setRepoUrl("");
        setSubmissionFileUrl("");
        setSubmissionFileName("");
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
      setSubmissionFileUrl(data?.file_url || "");
      setSubmissionFileName(data?.file_name || "");
      setTaskNotes(data?.notes || "");
    };

    loadSubmission();
    return () => {
      isMounted = false;
    };
  }, [user?.id, isTeacherPreview, currentLesson?.id, currentLesson?.has_task]);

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

  const canAccessCurrentLesson =
    currentLesson.is_free_preview ||
    (isAuthenticated && (isEnrolled || isTeacherPreview));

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
  const directVideoUrl =
    currentLesson.video_url && !embedUrl ? currentLesson.video_url : null;
  const requiredQuizScore = currentLesson.min_quiz_score ?? 70;
  const canCompleteLesson = isCompleted || quizPassed;

  const taskMode = currentLesson.task_submission_type || "both";
  const allowLink = taskMode === "both" || taskMode === "link";
  const allowFile = taskMode === "both" || taskMode === "file";

  const handleMarkCompleteAndNext = async () => {
    if (isTeacherPreview) return;

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    if (!canCompleteLesson) {
      alert(
        `Selesaikan kuis evaluasi modul ini dengan skor minimal ${requiredQuizScore}% terlebih dahulu.`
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

  const handleStudentFileUpload = async (e) => {
    if (isTeacherPreview) return;
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    if (file.size > 25 * 1024 * 1024) {
      alert("Ukuran file maksimal 25MB.");
      e.target.value = "";
      return;
    }

    setUploadingTaskFile(true);
    try {
      const ext = file.name.split(".").pop();
      const safeName = `${user.id}-${currentLesson.id}-${Date.now()}.${ext}`;
      const filePath = `submissions/${safeName}`;

      const { error } = await supabase.storage
        .from("course-media")
        .upload(filePath, file, { upsert: true });

      if (error) throw error;

      const { data: pub } = supabase.storage
        .from("course-media")
        .getPublicUrl(filePath);

      setSubmissionFileUrl(pub.publicUrl);
      setSubmissionFileName(file.name);
    } catch (err) {
      alert("Gagal mengunggah file tugas: " + err.message);
    } finally {
      setUploadingTaskFile(false);
      e.target.value = "";
    }
  };

  const handleSubmitTask = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || isTeacherPreview) return;

    const hasLink = Boolean(repoUrl.trim());
    const hasFile = Boolean(submissionFileUrl.trim());

    if (!hasLink && !hasFile) {
      alert(
        taskMode === "file"
          ? "Silakan unggah file tugas terlebih dahulu."
          : taskMode === "link"
            ? "Silakan masukkan link URL tugas terlebih dahulu."
            : "Masukkan link URL tugas atau unggah file tugas terlebih dahulu."
      );
      return;
    }

    setSubmittingTask(true);
    const { data, error } = await supabase
      .from("submissions")
      .upsert(
        {
          user_id: user.id,
          lesson_id: currentLesson.id,
          repo_or_demo_url: repoUrl.trim() || null,
          file_url: submissionFileUrl.trim() || null,
          file_name: submissionFileName.trim() || null,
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

  const hasScore =
    submission?.score !== null && submission?.score !== undefined;

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:px-8 lg:grid-cols-12">
      {/* SIDEBAR KURIKULUM */}
      <aside className="lg:col-span-4 xl:col-span-3">
        <div className="sticky top-20 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Link
            to={isTeacherPreview ? "/ruang-pengajar" : `/kelas/${course.slug}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>
              {isTeacherPreview ? "Kembali ke Ruang Pengajar" : "Silabus Kelas"}
            </span>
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
                    const done = !isTeacherPreview && completedIds.has(les.id);
                    const unlocked =
                      les.is_free_preview ||
                      (isAuthenticated && (isEnrolled || isTeacherPreview));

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
        {/* 1. BANNER MODE PRATINJAU PENGAJAR / ADMIN */}
        {isTeacherPreview && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/35 bg-sky-500/10 px-5 py-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <div>
                <p className="font-bold text-sky-300">
                  Mode Pratinjau Pengajar / Admin (View Only)
                </p>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  Kamu sedang meninjau tampilan modul sebagaimana dilihat oleh
                  peserta kelas. Progres penyelesaian materi tidak dicatat.
                </p>
              </div>
            </div>

            <Link
              to="/ruang-pengajar"
              className="shrink-0 rounded-full border border-sky-400/40 bg-sky-500/20 px-4 py-1.5 font-bold text-sky-200 transition hover:bg-sky-500/30"
            >
              Ke Ruang Pengajar
            </Link>
          </div>
        )}

        <article className="animate-impeccable-rise rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10">
          {currentLesson.thumbnail_url && (
            <div className="mb-6 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-black/20">
              <img
                src={currentLesson.thumbnail_url}
                alt={currentLesson.title}
                className="max-h-80 w-full object-cover"
              />
            </div>
          )}

          <div className="border-b border-[var(--border-hairline)] pb-5">
            <h1 className="text-2xl font-extrabold tracking-[-0.025em] sm:text-3xl">
              {currentLesson.title}
            </h1>
            <p className="mt-1.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
              Modul {currentIndex + 1} dari {allLessons.length}
            </p>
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

          {directVideoUrl && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-black">
              <video
                src={directVideoUrl}
                controls
                playsInline
                className="aspect-video w-full"
              />
            </div>
          )}

          <div className="mt-6 leading-relaxed">
            <MarkdownRenderer
              content={currentLesson.content_md || "*Materi sedang disusun.*"}
            />
          </div>

          {currentLesson.attachment_url && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 sm:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
                  <Paperclip className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-sky-300">
                    Lampiran / Materi Pendukung Modul
                  </p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {currentLesson.attachment_name || "File Lampiran Modul"}
                  </p>
                </div>
              </div>

              <a
                href={currentLesson.attachment_url}
                target="_blank"
                rel="noopener noreferrer"
                download={currentLesson.attachment_name || true}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-stone-950 transition hover:bg-sky-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Lampiran</span>
              </a>
            </div>
          )}
        </article>

        {/* Kuis Evaluasi Modul */}
        <LessonQuizBox
          lessonId={currentLesson.id}
          minScore={requiredQuizScore}
          onPassed={(passed) => setQuizPassed(passed)}
        />

        {/* 3. FORM TUGAS PRAKTIK (MODE VIEW ONLY UNTUK PENGAJAR/ADMIN) */}
        {currentLesson.has_task && (
          <section className="rounded-2xl border border-amber-500/35 bg-[var(--bg-surface)] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <h2 className="text-sm font-bold tracking-tight">
                  Tugas Praktik Modul Ini
                </h2>
              </div>

              {isTeacherPreview ? (
                <span className="rounded-full bg-sky-500/15 px-3 py-1 text-[11px] font-semibold text-sky-300">
                  Pratinjau Form Tugas Peserta
                </span>
              ) : (
                submission && (
                  <div className="flex items-center gap-2">
                    {hasScore && (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                        Nilai: {submission.score}/100
                      </span>
                    )}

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
                  </div>
                )
              )}
            </div>

            {currentLesson.task_instruction && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {currentLesson.task_instruction}
              </p>
            )}

            {!isTeacherPreview && (submission?.feedback || hasScore) && (
              <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300">
                    Hasil Penilaian & Feedback Pengajar:
                  </p>
                  {hasScore && (
                    <span className="rounded-lg bg-emerald-500/20 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                      Skor: {submission.score} / 100
                    </span>
                  )}
                </div>
                {submission?.feedback && (
                  <p className="mt-1.5 text-[var(--text-primary)]">
                    {submission.feedback}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmitTask} className="mt-5 space-y-3.5">
              {allowLink && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Link GitHub Repo / Live Demo / Google Drive{" "}
                    {taskMode === "both" ? "(Opsional jika upload file)" : "*"}
                  </label>
                  <input
                    type="url"
                    disabled={isTeacherPreview}
                    required={taskMode === "link"}
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/username/proyek atau https://..."
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs focus:border-amber-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              )}

              {allowFile && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Upload File Hasil Tugas (PDF, ZIP, DOCX, Gambar, Kode · Maks
                    25MB){" "}
                    {taskMode === "both" ? "(Opsional jika isi link)" : "*"}
                  </label>

                  {submissionFileUrl && !isTeacherPreview ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs">
                      <a
                        href={submissionFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-w-0 items-center gap-2 font-semibold text-amber-300 underline"
                      >
                        <Paperclip className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {submissionFileName || "File Tugas Terunggah"}
                        </span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          setSubmissionFileUrl("");
                          setSubmissionFileName("");
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  ) : (
                    <label
                      className={`flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3.5 text-xs font-semibold transition ${
                        isTeacherPreview
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:border-amber-500"
                      }`}
                    >
                      <Upload className="h-4 w-4 text-amber-400" />
                      <span>
                        {uploadingTaskFile
                          ? "Mengunggah file tugas..."
                          : "Pilih File Tugas dari Perangkat"}
                      </span>
                      <input
                        type="file"
                        disabled={isTeacherPreview || uploadingTaskFile}
                        onChange={handleStudentFileUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Catatan Singkat untuk Pengajar (Opsional)
                </label>
                <input
                  type="text"
                  disabled={isTeacherPreview}
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  placeholder="Tuliskan keterangan tambahan bila perlu..."
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs focus:border-amber-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {isTeacherPreview ? (
                <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-[11px] text-[var(--text-secondary)]">
                  Pengumpulan tugas hanya aktif untuk peserta kelas.
                </p>
              ) : (
                <button
                  type="submit"
                  disabled={submittingTask || uploadingTaskFile}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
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
              )}
            </form>
          </section>
        )}

        {/* 2. NAVIGASI BAWAH (TANPA TOMBOL SELESAIKAN KELAS UNTUK PENGAJAR/ADMIN) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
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

          {isTeacherPreview ? (
            nextLesson ? (
              <Link
                to={`/belajar/${course.slug}/${nextLesson.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-5 py-2.5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
              >
                <span>Lanjut Modul Berikutnya</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/ruang-pengajar"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-2.5 text-xs font-bold transition hover:border-amber-500/50"
              >
                <span>Selesai Pratinjau · Kembali ke Ruang Pengajar</span>
              </Link>
            )
          ) : (
            <button
              type="button"
              disabled={marking || !canCompleteLesson}
              onClick={handleMarkCompleteAndNext}
              title={
                !canCompleteLesson
                  ? `Lulus kuis evaluasi modul (skor minimal ${requiredQuizScore}%) terlebih dahulu`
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
          )}
        </div>
      </div>
    </div>
  );
}