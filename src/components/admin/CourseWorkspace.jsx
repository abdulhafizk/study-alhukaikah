import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import {
  ArrowLeft,
  Settings,
  Users,
  Plus,
  Trash2,
  BookOpen,
  Layers,
  Save,
  FileCode2,
  HelpCircle,
  Lock,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatRupiah } from "../../utils/billing";
import RichTextEditor from "./RichTextEditor";
import MarkdownRenderer from "../MarkdownRenderer";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function CourseWorkspace({
  course,
  studentCount,
  onBack,
  onOpenSettings,
  onViewStudents,
  onRefreshCourses,
  flash,
}) {
  // Form Bab Baru
  const [chapterTitle, setChapterTitle] = useState("");

  // Form Modul Baru / Edit
  const [targetChapterId, setTargetChapterId] = useState("");
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonVideo, setLessonVideo] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [lessonPreview, setLessonPreview] = useState(false);
  const [lessonHasTask, setLessonHasTask] = useState(false);
  const [lessonTaskInstruction, setLessonTaskInstruction] = useState("");
  const [showMdPreview, setShowMdPreview] = useState(false);

  // State Kuis Modul
  const [quizzes, setQuizzes] = useState([]);
  const [quizQuestion, setQuizQuestion] = useState("");
  const [quizOptions, setQuizOptions] = useState(["", "", "", ""]);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [quizExplanation, setQuizExplanation] = useState("");

  useEffect(() => {
    if (course?.chapters?.length > 0 && !targetChapterId) {
      setTargetChapterId(course.chapters[0].id);
    }
  }, [course, targetChapterId]);

  const fetchLessonQuizzes = useCallback(async (lessonId) => {
    if (!lessonId) {
      setQuizzes([]);
      return;
    }
    const { data, error } = await supabase
      .from("lesson_quizzes")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("order_index", { ascending: true });

    if (!error && data) {
      setQuizzes(data);
    }
  }, []);

  const resetLessonForm = (chapterId = "") => {
    if (chapterId) setTargetChapterId(chapterId);
    setEditingLessonId(null);
    setLessonTitle("");
    setLessonVideo("");
    setLessonContent("");
    setLessonPreview(false);
    setLessonHasTask(false);
    setLessonTaskInstruction("");
    setQuizzes([]);
    setQuizQuestion("");
    setQuizOptions(["", "", "", ""]);
    setQuizCorrectIndex(0);
    setQuizExplanation("");
  };

  // --- HANDLER BAB ---
  const handleCreateChapter = async (e) => {
    e.preventDefault();
    if (!course || !chapterTitle.trim()) return;

    const nextIndex = course.chapters?.length || 0;
    const { data, error } = await supabase
      .from("chapters")
      .insert({
        course_id: course.id,
        title: chapterTitle.trim(),
        order_index: nextIndex,
      })
      .select()
      .single();

    if (error) {
      alert("Gagal menambah bab: " + error.message);
      return;
    }

    setChapterTitle("");
    setTargetChapterId(data.id);
    await onRefreshCourses();
    flash("Bab baru ditambahkan.");
  };

  const handleDeleteChapter = async (chapter) => {
    if (
      !confirm(
        `Hapus "${chapter.title}" beserta seluruh modul di dalamnya?`
      )
    )
      return;

    const { error } = await supabase
      .from("chapters")
      .delete()
      .eq("id", chapter.id);

    if (!error) {
      if (targetChapterId === chapter.id) {
        resetLessonForm("");
      }
      await onRefreshCourses();
      flash("Bab berhasil dihapus.");
    }
  };

  // --- HANDLER MODUL ---
  const handleEditLesson = async (chapterId, lesson) => {
    setTargetChapterId(chapterId);
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonVideo(lesson.video_url || "");
    setLessonContent(lesson.content_md || "");
    setLessonPreview(Boolean(lesson.is_free_preview));
    setLessonHasTask(Boolean(lesson.has_task));
    setLessonTaskInstruction(lesson.task_instruction || "");
    await fetchLessonQuizzes(lesson.id);
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    if (!targetChapterId || !lessonTitle.trim()) return;

    const chapterObj = course?.chapters?.find(
      (ch) => ch.id === targetChapterId
    );
    const payload = {
      chapter_id: targetChapterId,
      title: lessonTitle.trim(),
      slug: slugify(lessonTitle),
      video_url: lessonVideo.trim() || null,
      content_md: lessonContent,
      is_free_preview: lessonPreview,
      has_task: lessonHasTask,
      task_instruction: lessonHasTask ? lessonTaskInstruction.trim() : null,
    };

    if (editingLessonId) {
      const { error } = await supabase
        .from("lessons")
        .update(payload)
        .eq("id", editingLessonId);
      if (error) {
        alert("Gagal memperbarui modul: " + error.message);
        return;
      }
      flash("Perubahan modul disimpan.");
    } else {
      const nextOrder = chapterObj?.lessons?.length || 0;
      const { data, error } = await supabase
        .from("lessons")
        .insert({ ...payload, order_index: nextOrder })
        .select()
        .single();
      if (error) {
        alert("Gagal menyimpan modul baru: " + error.message);
        return;
      }
      setEditingLessonId(data.id);
      await fetchLessonQuizzes(data.id);
      flash(
        "Modul materi baru disimpan. Kamu sekarang bisa menambahkan soal kuis di bawah."
      );
    }

    await onRefreshCourses();
  };

  const handleDeleteLesson = async (lessonId) => {
    if (!confirm("Hapus modul materi ini?")) return;
    const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
    if (!error) {
      if (editingLessonId === lessonId) resetLessonForm();
      await onRefreshCourses();
      flash("Modul dihapus.");
    }
  };

  // --- HANDLER KUIS ---
  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (!editingLessonId || !quizQuestion.trim()) return;

    const cleanedOptions = quizOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanedOptions.length < 2) {
      alert("Isi minimal 2 pilihan jawaban.");
      return;
    }

    const { error } = await supabase.from("lesson_quizzes").insert({
      lesson_id: editingLessonId,
      question: quizQuestion.trim(),
      options: cleanedOptions,
      correct_index: Math.min(quizCorrectIndex, cleanedOptions.length - 1),
      explanation: quizExplanation.trim() || null,
      order_index: quizzes.length,
    });

    if (error) {
      alert("Gagal menambah soal kuis: " + error.message);
      return;
    }

    setQuizQuestion("");
    setQuizOptions(["", "", "", ""]);
    setQuizCorrectIndex(0);
    setQuizExplanation("");
    await fetchLessonQuizzes(editingLessonId);
    flash("Soal kuis berhasil ditambahkan ke modul.");
  };

  const handleDeleteQuiz = async (quizId) => {
    const { error } = await supabase
      .from("lesson_quizzes")
      .delete()
      .eq("id", quizId);

    if (!error) {
      await fetchLessonQuizzes(editingLessonId);
      flash("Soal kuis dihapus.");
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER WORKSPACE KELAS */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold transition hover:border-amber-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Semua Kelas</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold sm:text-lg">{course.title}</h2>
              {course.is_private && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                  <Lock className="h-2.5 w-2.5" />
                  <span>Privat: {course.invite_code}</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {course.level} · {course.chapters?.length || 0} Bab ·{" "}
              {course.is_paid
                ? formatRupiah(course.discount_price || course.price)
                : "Gratis"}{" "}
              · {course.is_published ? "Live" : "Draft"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewStudents(course.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold hover:border-amber-600"
          >
            <Users className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
            <span>Peserta ({studentCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettings(course)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Pengaturan Kelas</span>
          </button>
        </div>
      </div>

      {/* GRID UTAMA: KIRI = BAB & MODUL | KANAN = EDITOR MATERI & KUIS */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* KOLOM KIRI: STRUKTUR BAB & DAFTAR MODUL */}
        <aside className="space-y-4 lg:sticky lg:top-32 lg:col-span-4">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em]">
              Struktur Bab ({course.chapters?.length || 0})
            </h3>

            {/* Form Tambah Bab */}
            <form onSubmit={handleCreateChapter} className="mt-3 flex gap-2">
              <input
                type="text"
                required
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="Judul Bab Baru..."
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-amber-700 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>+ Bab</span>
              </button>
            </form>

            {/* Daftar Bab & Modul */}
            <div className="mt-4 max-h-[65vh] space-y-3 overflow-y-auto pr-1">
              {course.chapters?.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  Belum ada bab. Tambahkan bab pertama di atas.
                </p>
              ) : (
                course.chapters.map((ch, idx) => (
                  <div
                    key={ch.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold leading-snug">
                        {String(idx + 1).padStart(2, "0")}. {ch.title}
                      </p>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => resetLessonForm(ch.id)}
                          title="Tambah modul di bab ini"
                          className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold hover:border-amber-600"
                        >
                          + Modul
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteChapter(ch)}
                          title="Hapus Bab"
                          className="cursor-pointer rounded-lg p-1 text-[var(--text-secondary)] hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {ch.lessons?.length > 0 ? (
                      <ul className="mt-2.5 space-y-1.5">
                        {ch.lessons.map((les) => {
                          const isEditing = editingLessonId === les.id;
                          return (
                            <li
                              key={les.id}
                              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                                isEditing
                                  ? "border-amber-600 bg-amber-500/15"
                                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleEditLesson(ch.id, les)}
                                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left font-medium hover:text-amber-700 dark:hover:text-amber-400"
                              >
                                <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                                <span className="truncate">{les.title}</span>
                                {les.is_free_preview && (
                                  <span className="shrink-0 rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 dark:text-sky-300">
                                    Preview
                                  </span>
                                )}
                                {les.has_task && (
                                  <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                                    Tugas
                                  </span>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteLesson(les.id)}
                                className="ml-1 shrink-0 cursor-pointer text-[var(--text-secondary)] hover:text-red-600"
                                title="Hapus Modul"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                        Belum ada modul.
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* KOLOM KANAN: EDITOR MODUL MATERI & KUIS */}
        <div className="space-y-6 lg:col-span-8">
          {course.chapters?.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
              Buat minimal satu bab di panel sebelah kiri sebelum menulis modul
              materi.
            </div>
          ) : (
            <>
              <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-[0.18em]">
                      {editingLessonId
                        ? "Edit Modul Materi"
                        : "Tulis Modul Materi Baru"}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {editingLessonId && (
                      <button
                        type="button"
                        onClick={() => resetLessonForm()}
                        className="cursor-pointer rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-semibold"
                      >
                        + Modul Baru
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowMdPreview((p) => !p)}
                      className="cursor-pointer rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-semibold"
                    >
                      {showMdPreview ? "Mode Tulis" : "Pratinjau Markdown"}
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSaveLesson} className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">
                        Pilih Bab
                      </label>
                      <select
                        value={targetChapterId}
                        onChange={(e) => setTargetChapterId(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                      >
                        {course.chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">
                        Judul Modul
                      </label>
                      <input
                        type="text"
                        required
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        placeholder="Mis. Pengenalan Tag Semantik HTML5"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">
                      Link Video YouTube (Opsional)
                    </label>
                    <input
                      type="url"
                      value={lessonVideo}
                      onChange={(e) => setLessonVideo(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                    />
                  </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold">
                        Isi Materi
                      </label>
                      {showMdPreview ? (
                        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
                          <MarkdownRenderer
                            content={
                              cleanMarkdownIndentation(lessonContent) ||
                              "*Belum ada konten materi.*"
                            }
                          />
                        </div>
                      ) : (
                        <RichTextEditor
                          value={lessonContent}
                          onChange={setLessonContent}
                        />
                      )}
                    </div>

                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={lessonPreview}
                        onChange={(e) => setLessonPreview(e.target.checked)}
                      />
                      <span>Gratis Pratinjau (Bisa dibaca sebelum daftar)</span>
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={lessonHasTask}
                        onChange={(e) => setLessonHasTask(e.target.checked)}
                      />
                      <span>Sertakan Tugas Pengumpulan Link Repo/Demo</span>
                    </label>
                  </div>

                  {lessonHasTask && (
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">
                        Instruksi Tugas Praktik
                      </label>
                      <textarea
                        rows={2}
                        value={lessonTaskInstruction}
                        onChange={(e) =>
                          setLessonTaskInstruction(e.target.value)
                        }
                        placeholder="Contoh: Buat halaman landing sederhana lalu kumpulkan link repositori GitHub atau Vercel."
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>
                      {editingLessonId
                        ? "Simpan Perubahan Modul"
                        : "Simpan Modul ke Bab"}
                    </span>
                  </button>
                </form>
              </section>

              {/* KELOLA KUIS PILIHAN GANDA */}
              {editingLessonId && (
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
                  <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] pb-4">
                    <HelpCircle className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-[0.18em]">
                      Kuis Pilihan Ganda Modul Ini ({quizzes.length} Soal)
                    </h3>
                  </div>

                  {quizzes.length > 0 && (
                    <ul className="mt-4 space-y-2.5">
                      {quizzes.map((q, idx) => (
                        <li
                          key={q.id}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs"
                        >
                          <div>
                            <p className="font-bold">
                              {idx + 1}. {q.question}
                            </p>
                            <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                              Jawaban benar:{" "}
                              {Array.isArray(q.options)
                                ? q.options[q.correct_index]
                                : "-"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuiz(q.id)}
                            className="cursor-pointer text-[var(--text-secondary)] hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form onSubmit={handleAddQuiz} className="mt-5 space-y-3">
                    <input
                      type="text"
                      required
                      value={quizQuestion}
                      onChange={(e) => setQuizQuestion(e.target.value)}
                      placeholder="Tulis pertanyaan evaluasi..."
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                    />

                    <div className="grid gap-2 sm:grid-cols-2">
                      {quizOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correctOption"
                            checked={quizCorrectIndex === idx}
                            onChange={() => setQuizCorrectIndex(idx)}
                            title="Tandai sebagai jawaban benar"
                          />
                          <input
                            type="text"
                            required={idx < 2}
                            value={opt}
                            onChange={(e) => {
                              const next = [...quizOptions];
                              next[idx] = e.target.value;
                              setQuizOptions(next);
                            }}
                            placeholder={`Pilihan ${String.fromCharCode(65 + idx)}`}
                            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-amber-600 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={quizExplanation}
                      onChange={(e) => setQuizExplanation(e.target.value)}
                      placeholder="Pembahasan singkat jawaban (opsional)"
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                    />

                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Soal Kuis</span>
                    </button>
                  </form>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}