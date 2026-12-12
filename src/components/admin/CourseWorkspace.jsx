import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Settings,
  Users,
  Plus,
  Trash2,
  BookOpen,
  Layers,
  Save,
  FileText,
  HelpCircle,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  ClipboardCheck,
  CheckCircle2,
  Check,
  Upload,
  Paperclip,
  PlaySquare,
  Image as ImageIcon,
  Award,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatRupiah } from "../../utils/billing";
import RichTextEditor from "./RichTextEditor";
import ConfirmDialog from "../ui/ConfirmDialog";
import CoverImageUploader from "./CoverImageUploader";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function extractYouTubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function getCaretScreenCoordinates(fallbackPos) {
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0).cloneRange();
    range.collapse(true);
    const rects = range.getClientRects();
    if (rects.length > 0) {
      const rect = rects[0];
      if (rect.left > 0 || rect.top > 0) {
        return {
          x: Math.min(window.innerWidth - 90, Math.max(90, rect.left + 16)),
          y: Math.max(24, rect.top - 34),
        };
      }
    }
  }

  const activeEl = document.activeElement;
  if (activeEl && activeEl !== document.body) {
    const rect = activeEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: Math.min(window.innerWidth - 90, Math.max(90, rect.left + 80)),
        y: Math.max(24, rect.top - 16),
      };
    }
  }

  return fallbackPos || { x: window.innerWidth / 2, y: 120 };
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
  // Layout & Sub-tab
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [editorTab, setEditorTab] = useState("content"); // "content" | "quiz" | "settings"

  // Form Bab Baru
  const [chapterTitle, setChapterTitle] = useState("");

  // Form Modul Baru / Edit
  const [targetChapterId, setTargetChapterId] = useState("");
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonThumbnail, setLessonThumbnail] = useState("");
  const [lessonVideo, setLessonVideo] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [lessonPreview, setLessonPreview] = useState(false);
  const [lessonHasTask, setLessonHasTask] = useState(false);
  const [lessonTaskType, setLessonTaskType] = useState("both"); // "both" | "file" | "link"
  const [lessonTaskInstruction, setLessonTaskInstruction] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [minQuizScore, setMinQuizScore] = useState(70);

  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [savingLesson, setSavingLesson] = useState(false);

  // Floating Pill "Sudah di-save" tepat di sebelah kursor
  const [cursorToast, setCursorToast] = useState(null);
  const lastMousePos = useRef({ x: 400, y: 260 });

  // State Kuis Modul
  const [quizzes, setQuizzes] = useState([]);
  const [quizQuestion, setQuizQuestion] = useState("");
  const [quizOptions, setQuizOptions] = useState(["", "", "", ""]);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [quizExplanation, setQuizExplanation] = useState("");

  // State ConfirmDialog Kustom
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  useEffect(() => {
    const trackMouse = (e) => {
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", trackMouse, { passive: true });
    return () => window.removeEventListener("mousemove", trackMouse);
  }, []);

  useEffect(() => {
    if (course?.chapters?.length > 0 && !targetChapterId) {
      setTargetChapterId(course.chapters[0].id);
    }
  }, [course, targetChapterId]);

  const triggerCursorSavedToast = useCallback((label = "Sudah di-save ✓") => {
    const coords = getCaretScreenCoordinates(lastMousePos.current);
    const id = Date.now();
    setCursorToast({ id, x: coords.x, y: coords.y, text: label });
    setTimeout(() => {
      setCursorToast((prev) => (prev?.id === id ? null : prev));
    }, 1850);
  }, []);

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
    setLessonThumbnail("");
    setLessonVideo("");
    setLessonContent("");
    setLessonPreview(false);
    setLessonHasTask(false);
    setLessonTaskType("both");
    setLessonTaskInstruction("");
    setAttachmentUrl("");
    setAttachmentName("");
    setMinQuizScore(70);
    setQuizzes([]);
    setQuizQuestion("");
    setQuizOptions(["", "", "", ""]);
    setQuizCorrectIndex(0);
    setQuizExplanation("");
    setEditorTab("content");
    setIsDirty(false);
  };

  // --- HANDLER UPLOAD VIDEO & LAMPIRAN MODUL ---
  const handleDirectVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingVideo(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `videos/vid-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error } = await supabase.storage
        .from("course-media")
        .upload(filePath, file, { upsert: true });

      if (error) throw error;

      const { data: pub } = supabase.storage
        .from("course-media")
        .getPublicUrl(filePath);

      setLessonVideo(pub.publicUrl);
      setIsDirty(true);
      flash?.("File video berhasil diunggah.");
    } catch (err) {
      flash?.("Gagal mengunggah video: " + err.message, "error");
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
  };

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAttachment(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `attachments/att-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error } = await supabase.storage
        .from("course-media")
        .upload(filePath, file, { upsert: true });

      if (error) throw error;

      const { data: pub } = supabase.storage
        .from("course-media")
        .getPublicUrl(filePath);

      setAttachmentUrl(pub.publicUrl);
      setAttachmentName(file.name);
      setIsDirty(true);
      flash?.("File lampiran modul berhasil diunggah.");
    } catch (err) {
      flash?.("Gagal mengunggah lampiran: " + err.message, "error");
    } finally {
      setUploadingAttachment(false);
      e.target.value = "";
    }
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
      flash?.("Gagal menambah bab: " + error.message, "error");
      return;
    }

    setChapterTitle("");
    setTargetChapterId(data.id);
    await onRefreshCourses();
    flash?.("Bab baru ditambahkan.");
  };

  const handleDeleteChapter = (chapter) => {
    setConfirmState({
      type: "delete-chapter",
      chapter,
      title: `Hapus Bab "${chapter.title}"?`,
      description:
        "Seluruh modul materi dan kuis di dalam bab ini akan ikut terhapus permanen.",
      confirmLabel: "Ya, Hapus Bab",
    });
  };

  // --- HANDLER MODUL ---
  const applySelectLesson = async (chapterId, lesson) => {
    setTargetChapterId(chapterId);
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonThumbnail(lesson.thumbnail_url || "");
    setLessonVideo(lesson.video_url || "");
    setLessonContent(lesson.content_md || "");
    setLessonPreview(Boolean(lesson.is_free_preview));
    setLessonHasTask(Boolean(lesson.has_task));
    setLessonTaskType(lesson.task_submission_type || "both");
    setLessonTaskInstruction(lesson.task_instruction || "");
    setAttachmentUrl(lesson.attachment_url || "");
    setAttachmentName(lesson.attachment_name || "");
    setMinQuizScore(lesson.min_quiz_score ?? 70);
    setIsDirty(false);
    await fetchLessonQuizzes(lesson.id);
  };

  const handleEditLesson = (chapterId, lesson) => {
    if (isDirty && editingLessonId !== lesson.id) {
      setConfirmState({
        type: "switch-lesson",
        chapterId,
        lesson,
        title: "Ada Perubahan Belum Disimpan",
        description:
          "Perubahan pada modul saat ini belum disimpan. Yakin ingin pindah ke modul lain?",
        confirmLabel: "Ya, Abaikan & Pindah",
      });
      return;
    }
    applySelectLesson(chapterId, lesson);
  };

  const saveCurrentLesson = useCallback(
    async (viaShortcut = false) => {
      if (!targetChapterId || !lessonTitle.trim()) {
        flash?.("Judul modul wajib diisi sebelum menyimpan.", "error");
        return;
      }

      setSavingLesson(true);
      const chapterObj = course?.chapters?.find(
        (ch) => ch.id === targetChapterId
      );
      const payload = {
        chapter_id: targetChapterId,
        title: lessonTitle.trim(),
        slug: slugify(lessonTitle),
        thumbnail_url: lessonThumbnail.trim() || null,
        video_url: lessonVideo.trim() || null,
        content_md: lessonContent,
        is_free_preview: lessonPreview,
        has_task: lessonHasTask,
        task_submission_type: lessonHasTask ? lessonTaskType : "both",
        task_instruction: lessonHasTask ? lessonTaskInstruction.trim() : null,
        attachment_url: attachmentUrl.trim() || null,
        attachment_name: attachmentName.trim() || null,
        min_quiz_score: Number(minQuizScore) || 70,
      };

      if (editingLessonId) {
        const { error } = await supabase
          .from("lessons")
          .update(payload)
          .eq("id", editingLessonId);
        setSavingLesson(false);
        if (error) {
          flash?.("Gagal memperbarui modul: " + error.message, "error");
          return;
        }
        setIsDirty(false);
        if (viaShortcut) {
          triggerCursorSavedToast("Sudah di-save ✓");
        } else {
          flash?.("Perubahan modul berhasil disimpan.");
        }
      } else {
        const nextOrder = chapterObj?.lessons?.length || 0;
        const { data, error } = await supabase
          .from("lessons")
          .insert({ ...payload, order_index: nextOrder })
          .select()
          .single();
        setSavingLesson(false);
        if (error) {
          flash?.("Gagal menyimpan modul baru: " + error.message, "error");
          return;
        }
        setEditingLessonId(data.id);
        setIsDirty(false);
        await fetchLessonQuizzes(data.id);
        if (viaShortcut) {
          triggerCursorSavedToast("Modul baru tersimpan ✓");
        } else {
          flash?.(
            "Modul materi baru disimpan. Sekarang kamu bisa menambah kuis."
          );
        }
      }

      await onRefreshCourses();
    },
    [
      targetChapterId,
      lessonTitle,
      course?.chapters,
      lessonThumbnail,
      lessonVideo,
      lessonContent,
      lessonPreview,
      lessonHasTask,
      lessonTaskType,
      lessonTaskInstruction,
      attachmentUrl,
      attachmentName,
      minQuizScore,
      editingLessonId,
      flash,
      fetchLessonQuizzes,
      onRefreshCourses,
      triggerCursorSavedToast,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCurrentLesson(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveCurrentLesson]);

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    await saveCurrentLesson(false);
  };

  const handleDeleteLesson = (lesson) => {
    setConfirmState({
      type: "delete-lesson",
      lesson,
      title: `Hapus Modul "${lesson.title}"?`,
      description: "Materi dan kuis dalam modul ini akan dihapus permanen.",
      confirmLabel: "Ya, Hapus Modul",
    });
  };

  const handleExecuteConfirm = async () => {
    if (!confirmState) return;

    if (confirmState.type === "switch-lesson") {
      const { chapterId, lesson } = confirmState;
      setConfirmState(null);
      await applySelectLesson(chapterId, lesson);
      return;
    }

    setConfirmLoading(true);

    if (confirmState.type === "delete-chapter") {
      const { chapter } = confirmState;
      const { error } = await supabase
        .from("chapters")
        .delete()
        .eq("id", chapter.id);

      setConfirmLoading(false);
      setConfirmState(null);

      if (error) {
        flash?.("Gagal menghapus bab: " + error.message, "error");
        return;
      }
      if (targetChapterId === chapter.id) {
        resetLessonForm("");
      }
      await onRefreshCourses();
      flash?.("Bab berhasil dihapus.");
      return;
    }

    if (confirmState.type === "delete-lesson") {
      const { lesson } = confirmState;
      const { error } = await supabase
        .from("lessons")
        .delete()
        .eq("id", lesson.id);

      setConfirmLoading(false);
      setConfirmState(null);

      if (error) {
        flash?.("Gagal menghapus modul: " + error.message, "error");
        return;
      }
      if (editingLessonId === lesson.id) resetLessonForm();
      await onRefreshCourses();
      flash?.("Modul dihapus.");
    }
  };

  // --- HANDLER KUIS ---
  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (!editingLessonId || !quizQuestion.trim()) return;

    const cleanedOptions = quizOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanedOptions.length < 2) {
      flash?.("Isi minimal 2 pilihan jawaban.", "error");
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
      flash?.("Gagal menambah soal kuis: " + error.message, "error");
      return;
    }

    setQuizQuestion("");
    setQuizOptions(["", "", "", ""]);
    setQuizCorrectIndex(0);
    setQuizExplanation("");
    await fetchLessonQuizzes(editingLessonId);
    flash?.("Soal kuis berhasil ditambahkan ke modul.");
  };

  const handleDeleteQuiz = async (quizId) => {
    const { error } = await supabase
      .from("lesson_quizzes")
      .delete()
      .eq("id", quizId);

    if (!error) {
      await fetchLessonQuizzes(editingLessonId);
      flash?.("Soal kuis dihapus.");
    }
  };

  const youtubeEmbed = extractYouTubeEmbedUrl(lessonVideo);

  return (
    <div className="space-y-5">
      {/* FLOATING TOAST TEPAT DI SEBELAH KURSOR KETIKA CTRL+S */}
      {cursorToast &&
        createPortal(
          <div
            key={cursorToast.id}
            style={{
              left: `${cursorToast.x}px`,
              top: `${cursorToast.y}px`,
            }}
            className="animate-cursor-saved pointer-events-none fixed z-[9999] inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/95 px-3 py-1 text-[11px] font-bold text-emerald-300 shadow-[0_8px_24px_rgba(16,185,129,0.28)] backdrop-blur-md"
          >
            <Check className="h-3 w-3 text-emerald-400" />
            <span>{cursorToast.text}</span>
          </div>,
          document.body
        )}

      {/* HEADER WORKSPACE KELAS */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold transition hover:border-amber-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali</span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={
              sidebarCollapsed
                ? "Tampilkan Panel Bab"
                : "Mode Fokus (Sembunyikan Panel Bab)"
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold transition hover:border-amber-500"
          >
            {sidebarCollapsed ? (
              <>
                <PanelLeftOpen className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Daftar Bab</span>
              </>
            ) : (
              <>
                <PanelLeftClose className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Mode Fokus</span>
              </>
            )}
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-sm font-extrabold sm:text-base">
                {course.title}
              </h2>
              {course.is_private && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  <Lock className="h-2.5 w-2.5" />
                  <span>{course.invite_code}</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {course.level} · {course.chapters?.length || 0} Bab ·{" "}
              {course.is_paid
                ? formatRupiah(course.discount_price || course.price)
                : "Gratis"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewStudents(course.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold hover:border-amber-500"
          >
            <Users className="h-3.5 w-3.5 text-amber-400" />
            <span>Peserta ({studentCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettings(course)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold hover:border-amber-500"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Pengaturan</span>
          </button>
        </div>
      </div>

      {/* GRID WORKSPACE */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* KOLOM KIRI: STRUKTUR BAB */}
        {!sidebarCollapsed && (
          <aside className="space-y-4 lg:sticky lg:top-6 lg:col-span-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                Struktur Bab ({course.chapters?.length || 0})
              </h3>

              <form onSubmit={handleCreateChapter} className="mt-3 flex gap-2">
                <input
                  type="text"
                  required
                  value={chapterTitle}
                  onChange={(e) => setChapterTitle(e.target.value)}
                  placeholder="Judul Bab Baru..."
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>+ Bab</span>
                </button>
              </form>

              <div className="mt-4 max-h-[68vh] space-y-3 overflow-y-auto pr-1">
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
                            className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold hover:border-amber-500"
                          >
                            + Modul
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChapter(ch)}
                            title="Hapus Bab"
                            className="cursor-pointer rounded-lg p-1 text-[var(--text-secondary)] hover:text-red-500"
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
                                    ? "border-amber-500 bg-amber-500/15"
                                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-amber-500/40"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleEditLesson(ch.id, les)}
                                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left font-medium"
                                >
                                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                  <span className="truncate">{les.title}</span>
                                  {les.is_free_preview && (
                                    <span className="shrink-0 rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-sky-300">
                                      Preview
                                    </span>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteLesson(les)}
                                  className="ml-1 shrink-0 cursor-pointer text-[var(--text-secondary)] hover:text-red-500"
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
        )}

        {/* KOLOM KANAN: STUDIO EDITOR MATERI */}
        <div
          className={
            sidebarCollapsed ? "lg:col-span-12" : "space-y-6 lg:col-span-8"
          }
        >
          {course.chapters?.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
              Buat minimal satu bab di panel sebelah kiri sebelum menulis modul
              materi.
            </div>
          ) : (
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              {/* BAR ATAS STUDIO */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setEditorTab("content")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                        editorTab === "content"
                          ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Konten Materi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditorTab("quiz")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                        editorTab === "quiz"
                          ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>Kuis ({quizzes.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditorTab("settings")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                        editorTab === "settings"
                          ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>Media & Tugas</span>
                    </button>
                  </div>

                  {savingLesson ? (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-400">
                      Menyimpan...
                    </span>
                  ) : isDirty ? (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-400">
                      ● Perubahan belum disimpan
                    </span>
                  ) : (
                    editingLessonId && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Tersimpan</span>
                      </span>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {editingLessonId && (
                    <button
                      type="button"
                      onClick={() => resetLessonForm()}
                      className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold hover:border-amber-500"
                    >
                      + Modul Baru
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={savingLesson}
                    onClick={() => saveCurrentLesson(false)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.3)] transition hover:bg-amber-500 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>
                      {savingLesson
                        ? "Menyimpan..."
                        : editingLessonId
                          ? "Simpan Modul"
                          : "Simpan Modul Baru"}
                    </span>
                  </button>
                </div>
              </div>

              {/* SUB-TAB 1: KONTEN MATERI */}
              {editorTab === "content" && (
                <form onSubmit={handleSaveLesson} className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Bab Modul
                      </label>
                      <select
                        value={targetChapterId}
                        onChange={(e) => {
                          setTargetChapterId(e.target.value);
                          setIsDirty(true);
                        }}
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none"
                      >
                        {course.chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-8">
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Judul Modul *
                      </label>
                      <input
                        type="text"
                        required
                        value={lessonTitle}
                        onChange={(e) => {
                          setLessonTitle(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="Mis. Pengenalan Tag Semantik HTML5"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-bold focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <RichTextEditor
                    value={lessonContent}
                    onChange={(val) => {
                      setLessonContent(val);
                      setIsDirty(true);
                    }}
                    flash={flash}
                  />
                </form>
              )}

              {/* SUB-TAB 2: KUIS PILIHAN GANDA + KKM */}
              {editorTab === "quiz" && (
                <div className="mt-5 space-y-5">
                  {/* Pengaturan Nilai Minimum Lulus (KKM) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Award className="h-4 w-4 text-amber-400" />
                      <div>
                        <p className="font-bold">Nilai Minimum Lulus (KKM)</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Skor minimal agar peserta dinyatakan lulus kuis modul
                          ini.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={5}
                        value={minQuizScore}
                        onChange={(e) => {
                          setMinQuizScore(Number(e.target.value));
                          setIsDirty(true);
                        }}
                        className="w-20 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-center font-bold focus:border-amber-500 focus:outline-none"
                      />
                      <span className="font-bold text-[var(--text-secondary)]">
                        %
                      </span>
                    </div>
                  </div>

                  {!editingLessonId ? (
                    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-8 text-center text-xs text-[var(--text-secondary)]">
                      Simpan modul materi terlebih dahulu sebelum menambahkan
                      soal kuis pilihan ganda.
                    </div>
                  ) : (
                    <>
                      {quizzes.length > 0 && (
                        <ul className="space-y-2.5">
                          {quizzes.map((q, idx) => (
                            <li
                              key={q.id}
                              className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs"
                            >
                              <div>
                                <p className="font-bold">
                                  {idx + 1}. {q.question}
                                </p>
                                <p className="mt-1 text-[11px] text-emerald-400">
                                  Jawaban benar:{" "}
                                  {Array.isArray(q.options)
                                    ? q.options[q.correct_index]
                                    : "-"}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteQuiz(q.id)}
                                className="cursor-pointer text-[var(--text-secondary)] hover:text-red-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      <form
                        onSubmit={handleAddQuiz}
                        className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                      >
                        <p className="text-xs font-bold">
                          Tambah Soal Evaluasi Baru
                        </p>
                        <input
                          type="text"
                          required
                          value={quizQuestion}
                          onChange={(e) => setQuizQuestion(e.target.value)}
                          placeholder="Tulis pertanyaan evaluasi..."
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none"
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
                                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>

                        <input
                          type="text"
                          value={quizExplanation}
                          onChange={(e) => setQuizExplanation(e.target.value)}
                          placeholder="Pembahasan singkat jawaban (opsional)"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs focus:border-amber-500 focus:outline-none"
                        />

                        <button
                          type="submit"
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white dark:bg-amber-400 dark:text-stone-950"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tambah Soal Kuis</span>
                        </button>
                      </form>
                    </>
                  )}
                </div>
              )}

              {/* SUB-TAB 3: MEDIA, LAMPIRAN & TUGAS PRAKTIK */}
              {editorTab === "settings" && (
                <div className="mt-5 grid gap-5 text-xs lg:grid-cols-2">
                  {/* KOLOM KIRI: UPLOAD GAMBAR BANNER & LAMPIRAN MODUL */}
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                      <label className="mb-2 flex items-center gap-1.5 font-bold">
                        <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                        <span>Gambar Banner / Ilustrasi Modul (Opsional)</span>
                      </label>
                      <CoverImageUploader
                        value={lessonThumbnail}
                        onChange={(url) => {
                          setLessonThumbnail(url);
                          setIsDirty(true);
                        }}
                        flash={flash}
                      />
                    </div>

                    {/* UPLOAD FILE LAMPIRAN MODUL (PDF / ZIP / SLIDE) */}
                    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                      <label className="mb-1.5 flex items-center gap-1.5 font-bold">
                        <Paperclip className="h-3.5 w-3.5 text-sky-400" />
                        <span>File Lampiran / Handout Modul (Opsional)</span>
                      </label>
                      <p className="mb-3 text-[11px] text-[var(--text-secondary)]">
                        Unggah slide presentasi, modul PDF, atau starter code
                        (.zip) agar bisa diunduh peserta.
                      </p>

                      {attachmentUrl ? (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5">
                          <a
                            href={attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate font-semibold text-sky-300 underline"
                          >
                            {attachmentName || "Lampiran Modul"}
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setAttachmentUrl("");
                              setAttachmentName("");
                              setIsDirty(true);
                            }}
                            className="shrink-0 cursor-pointer text-rose-400 hover:text-rose-300"
                          >
                            Hapus
                          </button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 font-semibold transition hover:border-sky-400">
                          <Upload className="h-3.5 w-3.5 text-sky-400" />
                          <span>
                            {uploadingAttachment
                              ? "Mengunggah lampiran..."
                              : "Pilih File PDF / ZIP / PPTX"}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.zip,.rar,.ppt,.pptx,.doc,.docx"
                            disabled={uploadingAttachment}
                            onChange={handleAttachmentUpload}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* KOLOM KANAN: VIDEO UTAMA, PREVIEW & TUGAS */}
                  <div className="space-y-4">
                    {/* VIDEO UTAMA + LIVE PREVIEW */}
                    <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 font-bold">
                          <PlaySquare className="h-4 w-4 text-red-500" />
                          <span>Video Utama Modul (Opsional)</span>
                        </label>

                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold hover:border-amber-500">
                          <Upload className="h-3 w-3 text-amber-400" />
                          <span>
                            {uploadingVideo ? "Mengunggah..." : "Upload MP4"}
                          </span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm"
                            disabled={uploadingVideo}
                            onChange={handleDirectVideoUpload}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <input
                        type="url"
                        value={lessonVideo}
                        onChange={(e) => {
                          setLessonVideo(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="https://www.youtube.com/watch?v=... atau URL .mp4"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none"
                      />

                      {youtubeEmbed && (
                        <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                          <iframe
                            src={youtubeEmbed}
                            title="Pratinjau Video Modul"
                            className="aspect-video w-full"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>

                    {/* FREE PREVIEW */}
                    <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                      <div>
                        <p className="font-bold">
                          Gratis Pratinjau (Free Preview)
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Calon peserta dapat membaca modul ini sebelum
                          mendaftar kelas.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={lessonPreview}
                        onChange={(e) => {
                          setLessonPreview(e.target.checked);
                          setIsDirty(true);
                        }}
                      />
                    </label>

                    {/* TUGAS PRAKTIK */}
                    <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                      <label className="flex cursor-pointer items-center justify-between">
                        <div>
                          <p className="font-bold">
                            Sertakan Tugas Praktik Modul
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Peserta dapat mengumpulkan tugas melalui link
                            repo/demo atau unggah file langsung.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={lessonHasTask}
                          onChange={(e) => {
                            setLessonHasTask(e.target.checked);
                            setIsDirty(true);
                          }}
                        />
                      </label>

                      {lessonHasTask && (
                        <div className="space-y-3 pt-1">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                              Metode Pengumpulan Siswa
                            </label>
                            <select
                              value={lessonTaskType}
                              onChange={(e) => {
                                setLessonTaskType(e.target.value);
                                setIsDirty(true);
                              }}
                              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                            >
                              <option value="both">
                                Link URL atau Upload File (Keduanya)
                              </option>
                              <option value="file">
                                Hanya Upload File (PDF / ZIP / Gambar / Dokumen)
                              </option>
                              <option value="link">
                                Hanya Link Repo / Demo URL
                              </option>
                            </select>
                          </div>

                          <textarea
                            rows={3}
                            value={lessonTaskInstruction}
                            onChange={(e) => {
                              setLessonTaskInstruction(e.target.value);
                              setIsDirty(true);
                            }}
                            placeholder="Tuliskan instruksi lengkap tugas praktik di sini..."
                            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        loading={confirmLoading}
        onConfirm={handleExecuteConfirm}
        onCancel={() => !confirmLoading && setConfirmState(null)}
      />
    </div>
  );
}