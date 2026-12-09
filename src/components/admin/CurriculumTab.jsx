import { useState } from "react";
import {
  Plus,
  Settings,
  Trash2,
  Lock,
  Layers,
  Users,
  ArrowRight,
  BookOpen,
  GraduationCap,
} from "lucide-react";
import { formatRupiah } from "../../utils/billing";
import CourseSettingsModal from "./CourseSettingsModal";
import CourseWorkspace from "./CourseWorkspace";

export default function CurriculumTab({
  courses,
  teachers = [],
  isAdmin = true,
  currentUserId = null,
  selectedCourseId,
  setSelectedCourseId,
  loading,
  enrollments,
  onRefreshCourses,
  onOpenDeleteModal,
  onViewStudents,
  flash,
}) {
  const [workspaceCourseId, setWorkspaceCourseId] = useState(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [editingCourseSettings, setEditingCourseSettings] = useState(null);

  const activeWorkspaceCourse = courses.find(
    (c) => c.id === workspaceCourseId
  );

  const openCreateCourseModal = () => {
    setEditingCourseSettings(null);
    setSettingsModalOpen(true);
  };

  const openEditCourseSettingsModal = (course) => {
    setEditingCourseSettings(course);
    setSettingsModalOpen(true);
  };

  return (
    <>
      {activeWorkspaceCourse ? (
        <CourseWorkspace
          course={activeWorkspaceCourse}
          studentCount={
            enrollments.filter((e) => e.course_id === activeWorkspaceCourse.id)
              .length
          }
          onBack={() => setWorkspaceCourseId(null)}
          onOpenSettings={openEditCourseSettingsModal}
          onViewStudents={onViewStudents}
          onRefreshCourses={onRefreshCourses}
          flash={flash}
        />
      ) : (
        <div className="space-y-6">
          {/* Header Gaya Executive Ambient Glow (Seragam) */}
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 dark:border-white/10 dark:bg-gradient-to-r dark:from-[#171412] dark:via-[#111216] dark:to-[#22121a]">
            <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Manajemen Kurikulum & Kelas</span>
                </div>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight">
                  {isAdmin
                    ? `Daftar Semua Kelas (${courses.length})`
                    : `Kelas yang Saya Ampu (${courses.length})`}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Pilih kelas untuk menyusun bab & materi, atau klik ikon
                  pengaturan untuk mengatur harga, pengajar, cover, dan akses
                  privat.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateCourseModal}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-xs font-bold text-white shadow-[0_0_25px_rgba(245,158,11,0.38)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Kelas Baru</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)] dark:border-white/10 dark:bg-[#111216]">
              Memuat daftar kelas...
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center dark:border-white/10 dark:bg-[#111216]">
              <p className="text-xs text-[var(--text-secondary)]">
                Belum ada kelas yang tersedia.
              </p>
              <button
                type="button"
                onClick={openCreateCourseModal}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.3)] dark:bg-amber-400 dark:text-stone-950"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Kelas Pertama</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const studentCount = enrollments.filter(
                  (e) => e.course_id === course.id
                ).length;
                const totalLessons = (course.chapters || []).reduce(
                  (acc, ch) => acc + (ch.lessons?.length || 0),
                  0
                );

                return (
                  <article
                    key={course.id}
                    className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-amber-500/60 dark:border-white/10 dark:bg-[#111216]"
                  >
                    <div>
                      <div className="relative h-36 w-full bg-[var(--bg-subtle)]">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
                            <BookOpen className="h-8 w-8 opacity-30" />
                          </div>
                        )}

                        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${
                              course.is_published
                                ? "bg-emerald-950/80 text-emerald-300"
                                : "bg-stone-900/80 text-stone-300"
                            }`}
                          >
                            {course.is_published ? "Live" : "Draft"}
                          </span>

                          {course.is_private && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/85 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-md">
                              <Lock className="h-2.5 w-2.5" />
                              <span>Privat</span>
                            </span>
                          )}
                        </div>

                        <div className="absolute right-3 top-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCourseSettingsModal(course)}
                            title="Pengaturan Kelas"
                            className="cursor-pointer rounded-full bg-stone-950/80 p-2 text-white backdrop-blur-md transition hover:bg-amber-500 hover:text-stone-950"
                          >
                            <Settings className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenDeleteModal(course)}
                            title="Hapus Kelas"
                            className="cursor-pointer rounded-full bg-stone-950/80 p-2 text-red-400 backdrop-blur-md transition hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                          <span>{course.level}</span>
                          <span className="text-amber-700 dark:text-amber-400">
                            {course.is_paid
                              ? formatRupiah(
                                  course.discount_price || course.price
                                )
                              : "Gratis"}
                          </span>
                        </div>

                        <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug">
                          {course.title}
                        </h3>

                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] dark:border-white/10">
                          <GraduationCap className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                          <span>
                            {course.teacher?.full_name || "Belum ada pengajar"}
                          </span>
                        </div>

                        {course.description && (
                          <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                            {course.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[var(--border-hairline)] px-5 py-3.5 dark:border-white/10">
                      <div className="mb-3 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          <span>
                            {course.chapters?.length || 0} Bab · {totalLessons}{" "}
                            Modul
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>{studentCount} Peserta</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseId(course.id);
                          setWorkspaceCourseId(course.id);
                        }}
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                      >
                        <span>Kelola Bab & Materi</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <CourseSettingsModal
        isOpen={settingsModalOpen}
        course={editingCourseSettings}
        teachers={teachers}
        isAdmin={isAdmin}
        currentUserId={currentUserId}
        onClose={() => setSettingsModalOpen(false)}
        onSaved={async (savedCourseId) => {
          await onRefreshCourses();
          if (!editingCourseSettings && savedCourseId) {
            setSelectedCourseId(savedCourseId);
            setWorkspaceCourseId(savedCourseId);
          }
        }}
        flash={flash}
      />
    </>
  );
}