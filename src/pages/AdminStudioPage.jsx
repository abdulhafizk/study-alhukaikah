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
  CheckCircle2,
  ExternalLink,
  Save,
  FileCode2,
} from "lucide-react";
import { supabase } from "../lib/supabase";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function AdminStudioPage() {
  const [activeTab, setActiveTab] = useState("curriculum"); // "curriculum" | "submissions"
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");

  // Form Kelas Baru
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseLevel, setCourseLevel] = useState("Beginner");
  const [courseThumb, setCourseThumb] = useState("");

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

  // State Submissions Peserta
  const [submissions, setSubmissions] = useState([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});

  const flash = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("courses")
      .select(
        `
        id, slug, title, description, level, thumbnail_url, is_published, created_at,
        chapters (
          id, title, order_index,
          lessons (
            id, slug, title, content_md, video_url, order_index, has_task, task_instruction, is_free_preview
          )
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat kursus:", error.message);
    } else {
      const normalized = (data || []).map((c) => ({
        ...c,
        chapters: (c.chapters || [])
          .sort((a, b) => a.order_index - b.order_index)
          .map((ch) => ({
            ...ch,
            lessons: (ch.lessons || []).sort(
              (a, b) => a.order_index - b.order_index
            ),
          })),
      }));
      setCourses(normalized);
      if (normalized.length > 0 && !selectedCourseId) {
        setSelectedCourseId(normalized[0].id);
      }
    }
    setLoading(false);
  }, [selectedCourseId]);

  const fetchSubmissions = useCallback(async () => {
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        id, repo_or_demo_url, notes, status, feedback, submitted_at,
        profiles ( full_name, username ),
        lessons ( title, chapters ( courses ( title ) ) )
      `
      )
      .order("submitted_at", { ascending: false });

    if (!error && data) {
      setSubmissions(data);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
    fetchSubmissions();
  }, [fetchCourses, fetchSubmissions]);

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) || courses[0] || null;

  useEffect(() => {
    if (activeCourse?.chapters?.length > 0 && !targetChapterId) {
      setTargetChapterId(activeCourse.chapters[0].id);
    }
  }, [activeCourse, targetChapterId]);

  // --- HANDLER KELAS ---
  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;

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
    setSelectedCourseId(data.id);
    await fetchCourses();
    flash("Kelas baru berhasil dibuat & dipublikasikan.");
  };

  const handleTogglePublish = async (course) => {
    const { error } = await supabase
      .from("courses")
      .update({ is_published: !course.is_published })
      .eq("id", course.id);

    if (!error) {
      await fetchCourses();
      flash(
        !course.is_published
          ? "Kelas dipublikasikan ke katalog."
          : "Kelas diubah menjadi Draft."
      );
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
    await fetchCourses();
    flash("Bab baru ditambahkan.");
  };

  // --- HANDLER MODUL ---
  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle("");
    setLessonVideo("");
    setLessonContent("");
    setLessonPreview(false);
    setLessonHasTask(false);
    setLessonTaskInstruction("");
  };

  const handleEditLesson = (chapterId, lesson) => {
    setTargetChapterId(chapterId);
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonVideo(lesson.video_url || "");
    setLessonContent(lesson.content_md || "");
    setLessonPreview(Boolean(lesson.is_free_preview));
    setLessonHasTask(Boolean(lesson.has_task));
    setLessonTaskInstruction(lesson.task_instruction || "");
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
      const { error } = await supabase
        .from("lessons")
        .insert({ ...payload, order_index: nextOrder });
      if (error) {
        alert("Gagal menyimpan modul baru: " + error.message);
        return;
      }
      flash("Modul materi baru berhasil ditambahkan.");
    }

    resetLessonForm();
    await fetchCourses();
  };

  const handleDeleteLesson = async (lessonId) => {
    if (!confirm("Hapus modul materi ini?")) return;
    const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
    if (!error) {
      if (editingLessonId === lessonId) resetLessonForm();
      await fetchCourses();
      flash("Modul dihapus.");
    }
  };

  // --- HANDLER REVIEW TUGAS ---
  const handleReviewSubmission = async (subId, newStatus) => {
    const feedback = feedbackDrafts[subId] ?? "";
    const { error } = await supabase
      .from("submissions")
      .update({ status: newStatus, feedback })
      .eq("id", subId);

    if (!error) {
      await fetchSubmissions();
      flash("Ulasan tugas peserta tersimpan.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      {/* Header Studio */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
            Studio Pengajar · study.alhukaikah.my.id
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Manajemen Kelas & Materi
          </h1>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("curriculum")}
            className={`cursor-pointer rounded-xl px-4 py-2 transition ${
              activeTab === "curriculum"
                ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Kurikulum & Modul
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("submissions")}
            className={`cursor-pointer rounded-xl px-4 py-2 transition ${
              activeTab === "submissions"
                ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Review Tugas ({submissions.length})
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {activeTab === "curriculum" ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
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
                            className="cursor-pointer text-left"
                          >
                            <p className="text-xs font-bold">{c.title}</p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                              {c.level} · {c.chapters?.length || 0} Bab
                            </p>
                          </button>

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
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* KOLOM KANAN: Struktur Bab & Editor Modul Markdown */}
          <div className="space-y-6 lg:col-span-8">
            {activeCourse ? (
              <>
                {/* Tambah Bab & Struktur Silabus */}
                <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
                        Kurikulum Aktif
                      </span>
                      <h2 className="text-lg font-bold">{activeCourse.title}</h2>
                    </div>

                    <form
                      onSubmit={handleCreateChapter}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        required
                        value={chapterTitle}
                        onChange={(e) => setChapterTitle(e.target.value)}
                        placeholder="Judul Bab Baru (mis. Bab 1: Fondasi)"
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

                  {/* Daftar Bab & Modul */}
                  <div className="mt-5 space-y-4">
                    {activeCourse.chapters?.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        Belum ada bab di kelas ini. Tambahkan bab pertama di
                        kolom kanan atas.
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
                            Batal Edit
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
                            rows={10}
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
              </>
            ) : (
              <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
                Buat kelas pertama di panel kiri untuk mulai menyusun bab dan
                modul materi.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB REVIEW TUGAS PESERTA */
        <div className="mt-8 space-y-4">
          {submissions.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
              Belum ada tugas proyek yang dikumpulkan peserta.
            </div>
          ) : (
            submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold">
                      {sub.profiles?.full_name || "Peserta"} ·{" "}
                      <span className="text-amber-700 dark:text-amber-400">
                        {sub.lessons?.title}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      Kelas: {sub.lessons?.chapters?.courses?.title}
                    </p>
                    {sub.notes && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        Catatan peserta: “{sub.notes}”
                      </p>
                    )}
                  </div>

                  <a
                    href={sub.repo_or_demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold hover:border-amber-600"
                  >
                    <span>Buka Link Karya</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row">
                  <input
                    type="text"
                    value={feedbackDrafts[sub.id] ?? sub.feedback ?? ""}
                    onChange={(e) =>
                      setFeedbackDrafts((prev) => ({
                        ...prev,
                        [sub.id]: e.target.value,
                      }))
                    }
                    placeholder="Tulis feedback atau catatan review untuk peserta..."
                    className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleReviewSubmission(sub.id, "reviewed")}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Tandai Lulus / Reviewed</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}