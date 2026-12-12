import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Filter,
  Paperclip,
  Search,
  Send,
  UserCheck,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function SubmissionsTab({
  submissions,
  onRefreshSubmissions,
  flash,
}) {
  const [selectedLessonFilter, setSelectedLessonFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "pending" | "reviewed"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubId, setSelectedSubId] = useState(null);

  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [scoreDrafts, setScoreDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  // Kumpulkan daftar unik tugas/modul dari data submissions
  const lessonOptions = useMemo(() => {
    const map = new Map();
    submissions.forEach((sub) => {
      const key = sub.lesson_id || sub.lessons?.title || "unknown";
      if (!map.has(key)) {
        map.set(key, {
          key,
          title: sub.lessons?.title || "Tugas Modul",
          courseTitle: sub.lessons?.chapters?.courses?.title || "Kelas",
        });
      }
    });
    return Array.from(map.values());
  }, [submissions]);

  // Filter berdasarkan tugas yang dipilih
  const lessonScopedSubmissions = useMemo(() => {
    if (selectedLessonFilter === "all") return submissions;
    return submissions.filter(
      (sub) =>
        (sub.lesson_id || sub.lessons?.title || "unknown") ===
        selectedLessonFilter
    );
  }, [submissions, selectedLessonFilter]);

  // Hitung statistik ala Google Classroom ("To review" vs "Reviewed")
  const counts = useMemo(() => {
    const toReview = lessonScopedSubmissions.filter(
      (s) => s.status !== "reviewed"
    ).length;
    const reviewed = lessonScopedSubmissions.filter(
      (s) => s.status === "reviewed"
    ).length;
    return {
      toReview,
      reviewed,
      total: lessonScopedSubmissions.length,
    };
  }, [lessonScopedSubmissions]);

  // Filter berdasarkan status & kata kunci pencarian
  const filteredSubmissions = useMemo(() => {
    return lessonScopedSubmissions.filter((sub) => {
      if (statusFilter === "pending" && sub.status === "reviewed") return false;
      if (statusFilter === "reviewed" && sub.status !== "reviewed") return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const name = (
          sub.profiles?.full_name ||
          sub.profiles?.username ||
          ""
        ).toLowerCase();
        const lesson = (sub.lessons?.title || "").toLowerCase();
        const course = (
          sub.lessons?.chapters?.courses?.title || ""
        ).toLowerCase();
        return name.includes(q) || lesson.includes(q) || course.includes(q);
      }
      return true;
    });
  }, [lessonScopedSubmissions, statusFilter, searchQuery]);

  // Pilih item pertama secara otomatis saat daftar berubah
  useEffect(() => {
    if (filteredSubmissions.length === 0) {
      setSelectedSubId(null);
      return;
    }
    const stillExists = filteredSubmissions.some((s) => s.id === selectedSubId);
    if (!stillExists) {
      setSelectedSubId(filteredSubmissions[0].id);
    }
  }, [filteredSubmissions, selectedSubId]);

  const activeSubmission = useMemo(
    () =>
      filteredSubmissions.find((s) => s.id === selectedSubId) ||
      filteredSubmissions[0] ||
      null,
    [filteredSubmissions, selectedSubId]
  );

  const handleReviewSubmission = async (sub, newStatus = "reviewed") => {
    if (!sub) return;
    setSavingId(sub.id);
    const feedback = feedbackDrafts[sub.id] ?? sub.feedback ?? "";
    const rawScore = scoreDrafts[sub.id] ?? sub.score ?? "";

    let parsedScore = null;
    if (rawScore !== "" && rawScore !== null && rawScore !== undefined) {
      const num = Number(rawScore);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        setSavingId(null);
        flash?.("Nilai tugas harus berupa angka antara 0 sampai 100.", "error");
        return;
      }
      parsedScore = Math.round(num);
    }

    const { error } = await supabase
      .from("submissions")
      .update({
        status: newStatus,
        feedback: feedback.trim() || null,
        score: parsedScore,
      })
      .eq("id", sub.id);

    setSavingId(null);
    if (error) {
      flash?.("Gagal menyimpan penilaian tugas: " + error.message, "error");
      return;
    }

    await onRefreshSubmissions();
    flash?.("Nilai dan ulasan tugas peserta berhasil dikembalikan.");
  };

  if (submissions.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
        Belum ada tugas proyek yang dikumpulkan peserta.
      </div>
    );
  }

  const activeLessonMeta =
    selectedLessonFilter === "all"
      ? {
          title: "Semua Tugas Peserta",
          courseTitle: "Seluruh Kelas yang Diampu",
        }
      : lessonOptions.find((l) => l.key === selectedLessonFilter) || {
          title: "Tugas Modul",
          courseTitle: "",
        };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl">
      {/* TOP ACTION BAR (ALA TOOLBAR GOOGLE CLASSROOM) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/30 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
            <FileText className="h-3.5 w-3.5 text-amber-500" />
            <select
              value={selectedLessonFilter}
              onChange={(e) => setSelectedLessonFilter(e.target.value)}
              className="max-w-[240px] bg-transparent font-semibold focus:outline-none"
            >
              <option value="all">Semua Tugas ({submissions.length})</option>
              {lessonOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.title} · {opt.courseTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
            <Filter className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent font-medium focus:outline-none"
            >
              <option value="all">Urutkan: Semua Status</option>
              <option value="pending">
                Menunggu Review ({counts.toReview})
              </option>
              <option value="reviewed">
                Sudah Dinilai ({counts.reviewed})
              </option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama peserta..."
              className="w-48 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pr-3 pl-8 text-xs focus:border-amber-500 focus:outline-none sm:w-56"
            />
          </div>

          <span className="hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] sm:inline-block">
            Skala: 100 Poin
          </span>
        </div>
      </div>

      {/* SPLIT-SCREEN WORKSPACE */}
      <div className="grid min-h-[540px] lg:grid-cols-12">
        {/* PANEL KIRI: DAFTAR SISWA & INPUT NILAI CEPAT */}
        <aside className="border-b border-[var(--border-hairline)] lg:col-span-5 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-amber-500" />
              <span>Daftar Peserta ({filteredSubmissions.length})</span>
            </span>
            <span>Nilai</span>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-secondary)]">
              Tidak ada pengumpulan yang cocok dengan filter saat ini.
            </div>
          ) : (
            <ul className="max-h-[580px] divide-y divide-[var(--border-hairline)] overflow-y-auto">
              {filteredSubmissions.map((sub) => {
                const isSelected = activeSubmission?.id === sub.id;
                const studentName =
                  sub.profiles?.full_name ||
                  sub.profiles?.username ||
                  "Peserta";
                const initials = studentName
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase();

                const currentScore =
                  scoreDrafts[sub.id] !== undefined
                    ? scoreDrafts[sub.id]
                    : (sub.score ?? "");

                return (
                  <li
                    key={sub.id}
                    onClick={() => setSelectedSubId(sub.id)}
                    className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 transition ${
                      isSelected
                        ? "bg-amber-500/10"
                        : "hover:bg-[var(--bg-subtle)]/40"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          sub.status === "reviewed"
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-amber-500/15 text-amber-500"
                        }`}
                      >
                        {initials || "P"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold">
                          {studentName}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {sub.lessons?.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              sub.status === "reviewed"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {sub.status === "reviewed" ? (
                              <>
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                <span>Dinilai</span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-2.5 w-2.5" />
                                <span>To Review</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Input Nilai Cepat ala Google Classroom (___/100) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1"
                    >
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={currentScore}
                        onChange={(e) =>
                          setScoreDrafts((prev) => ({
                            ...prev,
                            [sub.id]: e.target.value,
                          }))
                        }
                        placeholder="—"
                        className="w-10 bg-transparent text-right text-xs font-extrabold focus:outline-none"
                      />
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        /100
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* PANEL KANAN: COUNTER RINGKASAN & FORM PENILAIAN DETAIL */}
        <section className="flex flex-col justify-between bg-[var(--bg-canvas)]/40 p-6 lg:col-span-7">
          <div className="space-y-6">
            {/* Header Judul Tugas & Big Stat Counter */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {activeLessonMeta.courseTitle}
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold tracking-tight">
                  {activeLessonMeta.title}
                </h3>
              </div>

              <div className="flex items-center divide-x divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-2.5">
                <div className="px-4 text-center">
                  <p className="text-xl font-extrabold text-amber-500">
                    {counts.toReview}
                  </p>
                  <p className="text-[10px] font-semibold text-[var(--text-secondary)]">
                    To review
                  </p>
                </div>
                <div className="px-4 text-center">
                  <p className="text-xl font-extrabold text-emerald-500">
                    {counts.reviewed}
                  </p>
                  <p className="text-[10px] font-semibold text-[var(--text-secondary)]">
                    Graded
                  </p>
                </div>
                <div className="px-4 text-center">
                  <p className="text-xl font-extrabold">{counts.total}</p>
                  <p className="text-[10px] font-semibold text-[var(--text-secondary)]">
                    Turned in
                  </p>
                </div>
              </div>
            </div>

            {/* Detail Kartu Pengumpulan Peserta Terpilih */}
            {activeSubmission ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold">
                        {activeSubmission.profiles?.full_name || "Peserta"}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Modul:{" "}
                        <span className="font-semibold text-[var(--text-primary)]">
                          {activeSubmission.lessons?.title}
                        </span>
                        {activeSubmission.submitted_at && (
                          <>
                            {" "}
                            · Dikumpulkan{" "}
                            {new Date(
                              activeSubmission.submitted_at
                            ).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </>
                        )}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        activeSubmission.status === "reviewed"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {activeSubmission.status === "reviewed"
                        ? "Sudah Dinilai"
                        : "Menunggu Review"}
                    </span>
                  </div>

                  {/* Lampiran Karya Peserta (Card Grid ala Google Classroom) */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {activeSubmission.repo_or_demo_url && (
                      <a
                        href={activeSubmission.repo_or_demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs transition hover:border-amber-500"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold">
                            Link Repositori / Demo
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {activeSubmission.repo_or_demo_url}
                          </p>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-amber-500" />
                      </a>
                    )}

                    {activeSubmission.file_url && (
                      <a
                        href={activeSubmission.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs transition hover:bg-amber-500/20"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Paperclip className="h-4 w-4 shrink-0 text-amber-500" />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-amber-800 dark:text-amber-300">
                              {activeSubmission.file_name || "File Lampiran"}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              Klik untuk membuka / mengunduh
                            </p>
                          </div>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-amber-500" />
                      </a>
                    )}
                  </div>

                  {activeSubmission.notes && (
                    <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3.5 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Catatan Peserta
                      </p>
                      <p className="mt-1 leading-relaxed">
                        “{activeSubmission.notes}”
                      </p>
                    </div>
                  )}
                </div>

                {/* Form Penilaian & Private Comment */}
                <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="text-xs font-bold">
                      Penilaian & Komentar Privat
                    </label>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        Nilai Akhir:
                      </span>
                      <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={
                            scoreDrafts[activeSubmission.id] !== undefined
                              ? scoreDrafts[activeSubmission.id]
                              : (activeSubmission.score ?? "")
                          }
                          onChange={(e) =>
                            setScoreDrafts((prev) => ({
                              ...prev,
                              [activeSubmission.id]: e.target.value,
                            }))
                          }
                          placeholder="0-100"
                          className="w-14 bg-transparent text-center text-xs font-extrabold focus:outline-none"
                        />
                        <span className="text-xs font-semibold text-[var(--text-secondary)]">
                          / 100
                        </span>
                      </div>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={
                      feedbackDrafts[activeSubmission.id] ??
                      activeSubmission.feedback ??
                      ""
                    }
                    onChange={(e) =>
                      setFeedbackDrafts((prev) => ({
                        ...prev,
                        [activeSubmission.id]: e.target.value,
                      }))
                    }
                    placeholder="Tulis ulasan, apresiasi, atau catatan perbaikan untuk peserta..."
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                  />

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={savingId === activeSubmission.id}
                      onClick={() =>
                        handleReviewSubmission(activeSubmission, "reviewed")
                      }
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.25)] transition hover:bg-amber-500 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {savingId === activeSubmission.id
                          ? "Menyimpan..."
                          : activeSubmission.status === "reviewed"
                            ? "Perbarui & Kembalikan Nilai"
                            : "Return / Simpan Nilai"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)]">
                Pilih salah satu peserta di daftar sebelah kiri untuk memeriksa
                hasil tugasnya.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}