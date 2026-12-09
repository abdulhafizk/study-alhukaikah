import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  BookOpen,
  Layers,
  Save,
  FileCode2,
  HelpCircle,
  Lock,
  Users,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatRupiah } from "../../utils/billing";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function CurriculumTab({
  courses,
  selectedCourseId,
  setSelectedCourseId,
  loading,
  enrollments,
  onRefreshCourses,
  onOpenDeleteModal,
  onViewStudents,
  flash,
}) {
  // Form Kelas Baru
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseLevel, setCourseLevel] = useState("Beginner");
  const [courseThumb, setCourseThumb] = useState("");
  const [coursePrivate, setCoursePrivate] = useState(false);
  const [courseInviteCode, setCourseInviteCode] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");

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

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) || courses[0] || null;

  useEffect(() => {
    if (activeCourse?.chapters?.length > 0 && !targetChapterId) {
      setTargetChapterId(activeCourse.chapters[0].id);
    }
  }, [activeCourse, targetChapterId]);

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

  const resetLessonForm = () => {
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

  // --- HANDLER KELAS ---
  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;

    if (coursePrivate && !courseInviteCode.trim()) {
      alert("Isi kode undangan jika kelas diatur sebagai Privat.");
      return;
    }

    if (isPaid && (!price || Number(price) <= 0)) {
      alert("Isi harga normal kelas jika kelas diatur sebagai Berbayar.");
      return;
    }

    const slug = `${slugify(courseTitle)}-${Math.floor(100 + Math.random() * 900)}`;
    const { data, error } = await supabase
      .from("courses")
      .insert({
        title: courseTitle.trim(),
        slug,
        description: courseDesc.trim(),
        level: courseLevel,
        thumbnail_url: courseThumb.trim() || null,
        is_published: true,
        is_private: coursePrivate,
        invite_code: coursePrivate
          ? courseInviteCode.trim().toUpperCase()
          : null,
        is_paid: isPaid,
        price: isPaid ? Number(price) : 0,
        discount_price: isPaid && discountPrice ? Number(discountPrice) : null,
      })
      .select()
      .single();

    if (error) {
      alert("Gagal membuat kelas: " + error.message);
      return;
    }

    setCourseTitle("");
    setCourseDesc("");
    setCourseThumb("");
    setCoursePrivate(false);
    setCourseInviteCode("");
    setIsPaid(false);
    setPrice("");
    setDiscountPrice("");
    setSelectedCourseId(data.id);
    await onRefreshCourses();
    flash("Kelas baru berhasil dibuat & dipublikasikan.");
  };

  const handleTogglePublish = async (course) => {
    const { error } = await supabase
      .from("courses")
      .update({ is_published: !course.is_published })
      .eq("id", course.id);

    if (!error) {
      await onRefreshCourses();
      flash(
        !course.is_published
          ? "Kelas dipublikasikan ke katalog."
          : "Kelas diubah menjadi Draft."
      );
    }
  };

  const handleUpdateInviteSettings = async (course, isPrivate, inviteCode) => {
    const { error } = await supabase
      .from("courses")
      .update({
        is_private: isPrivate,
        invite_code: isPrivate ? inviteCode.trim().toUpperCase() : null,
      })
      .eq("id", course.id);

    if (!error) {
      await onRefreshCourses();
      flash("Pengaturan akses & kode undangan kelas diperbarui.");
    }
  };

  const handleUpdatePricingSettings = async (
    course,
    nextIsPaid,
    nextPrice,
    nextDiscountPrice
  ) => {
    const parsedPrice = nextIsPaid ? Math.max(0, Number(nextPrice) || 0) : 0;
    const parsedDiscount =
      nextIsPaid && nextDiscountPrice !== "" && Number(nextDiscountPrice) > 0
        ? Number(nextDiscountPrice)
        : null;

    const { error } = await supabase
      .from("courses")
      .update({
        is_paid: nextIsPaid,
        price: parsedPrice,
        discount_price: parsedDiscount,
      })
      .eq("id", course.id);

    if (!error) {
      await onRefreshCourses();
      flash("Pengaturan harga kelas diperbarui.");
    }
  };

  // --- HANDLER BAB ---
  const handleCreateChapter = async (e) => {
    e.preventDefault();
    if (!activeCourse || !chapterTitle.trim()) return;

    const nextIndex = activeCourse.chapters?.length || 0;
    const { data, error } = await supabase
      .from("chapters")
      .insert({
        course_id: activeCourse.id,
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

    const chapterObj = activeCourse?.chapters?.find(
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
    <div className="grid gap-8 lg:grid-cols-12">
      {/* KOLOM KIRI: Daftar Kelas & Form Buat Kelas Baru */}
      <div className="space-y-6 lg:col-span-4">
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.18em]">
            Buat Kelas Baru
          </h2>
          <form onSubmit={handleCreateCourse} className="mt-4 space-y-3">
            <input
              type="text"
              required
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="Judul Kelas (mis. React Modern dari Nol)"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
            />
            <textarea
              rows={2}
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
              placeholder="Deskripsi singkat kelas..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value)}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                type="url"
                value={courseThumb}
                onChange={(e) => setCourseThumb(e.target.value)}
                placeholder="URL Cover (opsional)"
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
            </div>

            {/* Opsi Kelas Berbayar */}
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => setIsPaid(e.target.checked)}
              />
              <span>Kelas Berbayar (Premium)</span>
            </label>

            {isPaid && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1000}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Harga Normal (Rp)"
                  className="w-full rounded-xl border border-amber-500/40 bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  placeholder="Harga Coret (opsional)"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                />
              </div>
            )}

            {/* Opsi Kelas Privat */}
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs">
              <input
                type="checkbox"
                checked={coursePrivate}
                onChange={(e) => setCoursePrivate(e.target.checked)}
              />
              <span>Kelas Privat (Wajib Kode Undangan)</span>
            </label>

            {coursePrivate && (
              <input
                type="text"
                required
                value={courseInviteCode}
                onChange={(e) => setCourseInviteCode(e.target.value)}
                placeholder="Kode Undangan (mis. BATCH-01)"
                className="w-full rounded-xl border border-amber-500/40 bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider focus:border-amber-600 focus:outline-none"
              />
            )}

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Kelas</span>
            </button>
          </form>
        </section>

        {/* Daftar Kelas */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.18em]">
            Daftar Kelas ({courses.length})
          </h2>

          {loading ? (
            <p className="mt-4 text-xs text-[var(--text-secondary)]">
              Memuat daftar kelas...
            </p>
          ) : courses.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--text-secondary)]">
              Belum ada kelas. Buat kelas pertamamu di form atas.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {courses.map((c) => {
                const selected = activeCourse?.id === c.id;
                const countStudents = enrollments.filter(
                  (e) => e.course_id === c.id
                ).length;

                return (
                  <li
                    key={c.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      selected
                        ? "border-amber-600 bg-amber-500/10"
                        : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseId(c.id);
                          setTargetChapterId(c.chapters?.[0]?.id || "");
                          resetLessonForm();
                        }}
                        className="flex-1 cursor-pointer text-left"
                      >
                        <p className="flex items-center gap-1.5 text-xs font-bold">
                          <span>{c.title}</span>
                          {c.is_private && (
                            <Lock className="h-3 w-3 text-amber-700 dark:text-amber-400" />
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {c.level} · {c.chapters?.length || 0} Bab ·{" "}
                          {countStudents} Peserta ·{" "}
                          <span className="font-semibold text-[var(--text-primary)]">
                            {c.is_paid
                              ? formatRupiah(c.discount_price || c.price)
                              : "Gratis"}
                          </span>
                        </p>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(c)}
                          title={
                            c.is_published
                              ? "Published (Klik untuk Draft)"
                              : "Draft (Klik untuk Publish)"
                          }
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            c.is_published
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-stone-500/15 text-[var(--text-secondary)]"
                          }`}
                        >
                          {c.is_published ? (
                            <>
                              <Eye className="h-3 w-3" />
                              <span>Live</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" />
                              <span>Draft</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenDeleteModal(c)}
                          title="Hapus Kelas"
                          className="cursor-pointer rounded-full border border-red-500/25 p-1.5 text-red-600 transition hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* KOLOM KANAN: Struktur Bab, Editor Modul & Kuis */}
      <div className="space-y-6 lg:col-span-8">
        {activeCourse ? (
          <>
            {/* Pengaturan Akses Kelas, Harga & Tambah Bab */}
            <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
                    Kurikulum Aktif
                  </span>
                  <h2 className="text-lg font-bold">{activeCourse.title}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewStudents(activeCourse.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold hover:border-amber-600"
                  >
                    <Users className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                    <span>
                      Lihat Peserta (
                      {
                        enrollments.filter(
                          (e) => e.course_id === activeCourse.id
                        ).length
                      }
                      )
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDeleteModal(activeCourse)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/35 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Kelas</span>
                  </button>

                  <form
                    onSubmit={handleCreateChapter}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={chapterTitle}
                      onChange={(e) => setChapterTitle(e.target.value)}
                      placeholder="Judul Bab Baru..."
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>+ Bab</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* Bar Pengaturan Harga Kelas */}
              <div
                key={`pricing-${activeCourse.id}`}
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-4 py-3 text-xs"
              >
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(activeCourse.is_paid)}
                    onChange={(e) =>
                      handleUpdatePricingSettings(
                        activeCourse,
                        e.target.checked,
                        activeCourse.price || 99000,
                        activeCourse.discount_price ?? ""
                      )
                    }
                  />
                  <span>Kelas Berbayar</span>
                </label>

                {activeCourse.is_paid && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Harga (Rp):
                    </span>
                    <input
                      type="number"
                      min={0}
                      defaultValue={activeCourse.price || 0}
                      onBlur={(e) =>
                        handleUpdatePricingSettings(
                          activeCourse,
                          true,
                          e.target.value,
                          activeCourse.discount_price ?? ""
                        )
                      }
                      className="w-28 rounded-lg border border-amber-500/40 bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold"
                    />
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Promo:
                    </span>
                    <input
                      type="number"
                      min={0}
                      placeholder="Opsional"
                      defaultValue={activeCourse.discount_price || ""}
                      onBlur={(e) =>
                        handleUpdatePricingSettings(
                          activeCourse,
                          true,
                          activeCourse.price || 0,
                          e.target.value
                        )
                      }
                      className="w-28 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Bar Pengaturan Kode Undangan Kelas */}
              <div
                key={`privacy-${activeCourse.id}`}
                className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-4 py-3 text-xs"
              >
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(activeCourse.is_private)}
                    onChange={(e) =>
                      handleUpdateInviteSettings(
                        activeCourse,
                        e.target.checked,
                        activeCourse.invite_code || "KELAS-IT"
                      )
                    }
                  />
                  <span>Mode Privat (Butuh Kode Undangan)</span>
                </label>

                {activeCourse.is_private && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Kode Akses:
                    </span>
                    <input
                      type="text"
                      defaultValue={activeCourse.invite_code || ""}
                      onBlur={(e) =>
                        handleUpdateInviteSettings(
                          activeCourse,
                          true,
                          e.target.value
                        )
                      }
                      className="w-32 rounded-lg border border-amber-500/40 bg-[var(--bg-canvas)] px-2.5 py-1 text-center text-xs font-bold uppercase tracking-wider"
                    />
                  </div>
                )}
              </div>

              {/* Daftar Bab & Modul */}
              <div className="mt-5 space-y-4">
                {activeCourse.chapters?.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Belum ada bab di kelas ini. Tambahkan bab pertama di kolom
                    kanan atas.
                  </p>
                ) : (
                  activeCourse.chapters.map((ch, idx) => (
                    <div
                      key={ch.id}
                      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 p-4"
                    >
                      <p className="text-xs font-bold">
                        {String(idx + 1).padStart(2, "0")}. {ch.title}
                      </p>
                      {ch.lessons?.length > 0 ? (
                        <ul className="mt-2.5 space-y-1.5">
                          {ch.lessons.map((les) => (
                            <li
                              key={les.id}
                              className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => handleEditLesson(ch.id, les)}
                                className="flex cursor-pointer items-center gap-2 text-left font-medium hover:text-amber-700 dark:hover:text-amber-400"
                              >
                                <BookOpen className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                                <span>{les.title}</span>
                                {les.is_free_preview && (
                                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                                    Preview
                                  </span>
                                )}
                                {les.has_task && (
                                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                    Tugas
                                  </span>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteLesson(les.id)}
                                className="cursor-pointer text-[var(--text-secondary)] hover:text-red-600"
                                title="Hapus Modul"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                          Belum ada modul di bab ini.
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Editor Modul Materi Markdown */}
            {activeCourse.chapters?.length > 0 && (
              <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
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
                        onClick={resetLessonForm}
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
                        {activeCourse.chapters.map((ch) => (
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
                    <label className="mb-1 block text-[11px] font-semibold">
                      Isi Materi (Mendukung Markdown & Blok Kode)
                    </label>
                    {showMdPreview ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
                        <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                          {lessonContent || "*Belum ada konten materi.*"}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <textarea
                        rows={9}
                        value={lessonContent}
                        onChange={(e) => setLessonContent(e.target.value)}
                        placeholder={`# Judul Materi\n\nPenjelasan konsep dasar...\n\n\`\`\`jsx\nfunction Halo() {\n  return <h1>Halo Dunia</h1>;\n}\n\`\`\``}
                        className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed focus:border-amber-600 focus:outline-none"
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
            )}

            {/* KELOLA KUIS PILIHAN GANDA */}
            {editingLessonId && (
              <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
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
        ) : (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
            Buat kelas pertama di panel kiri untuk mulai menyusun bab dan modul
            materi.
          </div>
        )}
      </div>
    </div>
  );
}