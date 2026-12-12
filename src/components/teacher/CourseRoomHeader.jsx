import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  FileCode2,
  MessageSquare,
  Users,
} from "lucide-react";

export default function CourseRoomHeader({
  course,
  studentCount,
  pendingSubsCount,
  activeTab,
  onSelectTab,
  onBack,
}) {
  const tabs = [
    {
      id: "forum",
      label: "Forum & Pengumuman",
      icon: MessageSquare,
    },
    {
      id: "tugas",
      label: "Tugas Siswa",
      icon: FileCode2,
      badge: pendingSubsCount > 0 ? pendingSubsCount : null,
    },
    {
      id: "materi",
      label: "Kurikulum & Materi",
      icon: BookOpen,
    },
    {
      id: "peserta",
      label: `Peserta (${studentCount})`,
      icon: Users,
    },
  ];

  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pt-4 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold transition hover:border-amber-500 dark:border-[var(--border-hairline)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Semua Kelas</span>
          </button>

          <div>
            <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
              {course.title}
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {course.level} · {studentCount} Peserta ·{" "}
              {course.chapters?.length || 0} Bab
            </p>
          </div>
        </div>

        <Link
          to={`/kelas/${course.slug}`}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold transition hover:border-amber-500 dark:border-[var(--border-hairline)]"
        >
          Pratinjau Halaman Siswa ↗
        </Link>
      </div>

      {/* 4 Tab Navigasi Ala Google Classroom */}
      <nav className="-mb-px flex gap-1 overflow-x-auto border-t border-[var(--border-hairline)] pt-1 dark:border-[var(--border-hairline)]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition ${
                isActive
                  ? "border-amber-500 text-amber-600 dark:text-amber-400"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== null && tab.badge !== undefined && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-stone-950">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}