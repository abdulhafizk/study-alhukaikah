import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  GraduationCap,
  Layers,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import SubmissionsTab from "../components/admin/SubmissionsTab";

export default function TeacherReferralHubPage() {
  const { user, isAuthenticated, isAdmin, isStaff, loading } = useAuth();

  // Level 1 (null) = Beranda Daftar Kelas Saya | Level 2 (course.id) = Masuk ke Ruang Kelas
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  // Tab dalam kelas: "forum" | "tugas" | "materi" | "peserta"
  const [activeCourseTab, setActiveCourseTab] = useState("forum");

  const [packages, setPackages] = useState([]);
  const [directCourses, setDirectCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [lessonProgress, setLessonProgress] = useState([]);

  const [loadingPage, setLoadingPage] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const [statusToast, setStatusToast] = useState({ type: "", text: "" });

  // Diskusi / Forum per Paket Referral yang terhubung dengan kelas
  const [selectedPkgId, setSelectedPkgId] = useState("");
  const [discussions, setDiscussions] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [sendingChat, setSendingChat] = useState(false);

  const flash = useCallback((text, type = "success") => {
    setStatusToast({ type, text });
    setTimeout(() => setStatusToast({ type: "", text: "" }), 3500);
  }, []);

  // 1. Muat Paket Referral + Kelas yang diampu langsung oleh pengajar
  const fetchTeacherWorkspace = useCallback(async () => {
    if (!user?.id || !isStaff) return;
    setLoadingPage(true);

    let allowedPkgIds = null;
    if (!isAdmin) {
      const { data: pivot } = await supabase
        .from("referral_code_teachers")
        .select("referral_code_id")
        .eq("teacher_id", user.id);

      allowedPkgIds = (pivot || []).map((p) => p.referral_code_id);
    }

    // Query paket referral (jika ada)
    let normalizedPkgs = [];
    if (isAdmin || (allowedPkgIds && allowedPkgIds.length > 0)) {
      let pkgQuery = supabase
        .from("referral_codes")
        .select(
          `
          id, code, title, description, is_active, created_at,
          referral_code_courses (
            course_id,
            courses (
              id, slug, title, description, level, thumbnail_url, is_published, teacher_id,
              teacher:profiles!courses_teacher_id_fkey ( id, full_name, username ),
              chapters (
                id, title, order_index,
                lessons ( id, slug, title, order_index, has_task, task_instruction, task_submission_type )
              )
            )
          ),
          referral_code_teachers (
            teacher_id,
            profiles ( id, full_name, username, role )
          ),
          referral_redemptions (
            id, user_id, redeemed_at,
            profiles ( id, full_name, username )
          )
        `
        )
        .order("created_at", { ascending: false });

      if (allowedPkgIds) {
        pkgQuery = pkgQuery.in("id", allowedPkgIds);
      }

      const { data: pkgData } = await pkgQuery;
      normalizedPkgs = (pkgData || []).map((pkg) => ({
        ...pkg,
        courses: (pkg.referral_code_courses || [])
          .map((rcc) => rcc.courses)
          .filter(Boolean),
        teachers: (pkg.referral_code_teachers || [])
          .map((rct) => rct.profiles)
          .filter(Boolean),
        members: pkg.referral_redemptions || [],
      }));
    }
    setPackages(normalizedPkgs);

    // Query kelas yang diampu langsung sebagai teacher_id (atau semua kelas jika admin)
    let courseQuery = supabase
      .from("courses")
      .select(
        `
        id, slug, title, description, level, thumbnail_url, is_published, teacher_id,
        teacher:profiles!courses_teacher_id_fkey ( id, full_name, username ),
        chapters (
          id, title, order_index,
          lessons ( id, slug, title, order_index, has_task, task_instruction, task_submission_type )
        )
      `
      )
      .order("created_at", { ascending: false });

    if (!isAdmin) {
      courseQuery = courseQuery.eq("teacher_id", user.id);
    }

    const { data: cData } = await courseQuery;
    setDirectCourses(cData || []);
    setLoadingPage(false);
  }, [user?.id, isAdmin, isStaff]);

  useEffect(() => {
    if (isAuthenticated && isStaff) {
      fetchTeacherWorkspace();
    }
  }, [isAuthenticated, isStaff, fetchTeacherWorkspace]);

  // Gabungkan semua kelas unik dari Paket Referral & Pengampu Langsung
  const myCourses = useMemo(() => {
    const map = new Map();

    const registerCourse = (rawCourse, pkg = null) => {
      if (!rawCourse?.id) return;
      const sortedChapters = (rawCourse.chapters || [])
        .slice()
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
        .map((ch) => ({
          ...ch,
          lessons: (ch.lessons || [])
            .slice()
            .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)),
        }));

      if (!map.has(rawCourse.id)) {
        map.set(rawCourse.id, {
          ...rawCourse,
          chapters: sortedChapters,
          linkedPackages: pkg ? [pkg] : [],
        });
      } else if (pkg) {
        const existing = map.get(rawCourse.id);
        if (!existing.linkedPackages.some((p) => p.id === pkg.id)) {
          existing.linkedPackages.push(pkg);
        }
      }
    };

    packages.forEach((pkg) => {
      pkg.courses.forEach((c) => registerCourse(c, pkg));
    });
    directCourses.forEach((c) => registerCourse(c, null));

    return Array.from(map.values());
  }, [packages, directCourses]);

  const myCourseIds = useMemo(
    () => new Set(myCourses.map((c) => c.id)),
    [myCourses]
  );

  // 2. Muat Tugas (Submissions), Peserta (Enrollments), dan Progres Belajar untuk kelas-kelas ini
  const fetchCourseActivityData = useCallback(async () => {
    if (myCourseIds.size === 0) {
      setSubmissions([]);
      setEnrollments([]);
      setLessonProgress([]);
      return;
    }

    const courseIdList = Array.from(myCourseIds);

    const [{ data: subData }, { data: enrollData }] = await Promise.all([
      supabase
        .from("submissions")
        .select(
          `
          id, user_id, lesson_id, repo_or_demo_url, file_url, file_name, score, notes, status, feedback, submitted_at,
          profiles ( id, full_name, username ),
          lessons (
            id, title, task_instruction, task_submission_type,
            chapters (
              courses ( id, title, slug )
            )
          )
        `
        )
        .order("submitted_at", { ascending: false }),
      supabase
        .from("enrollments")
        .select(
          `
          id, user_id, course_id, enrolled_at,
          profiles ( id, full_name, username )
        `
        )
        .in("course_id", courseIdList)
        .order("enrolled_at", { ascending: false }),
    ]);

    const filteredSubs = (subData || []).filter((s) =>
      myCourseIds.has(s.lessons?.chapters?.courses?.id)
    );
    setSubmissions(filteredSubs);
    setEnrollments(enrollData || []);

    const studentIds = Array.from(
      new Set((enrollData || []).map((e) => e.user_id).filter(Boolean))
    );
    if (studentIds.length > 0) {
      const { data: progData } = await supabase
        .from("lesson_progress")
        .select("user_id, lesson_id")
        .in("user_id", studentIds)
        .eq("is_completed", true);
      setLessonProgress(progData || []);
    } else {
      setLessonProgress([]);
    }
  }, [myCourseIds]);

  useEffect(() => {
    if (!loadingPage) {
      fetchCourseActivityData();
    }
  }, [loadingPage, fetchCourseActivityData]);

  // Kelas yang sedang dibuka di Level 2
  const activeCourse = useMemo(
    () => myCourses.find((c) => c.id === selectedCourseId) || null,
    [myCourses, selectedCourseId]
  );

  // Sinkronkan paket referral aktif saat masuk ke suatu kelas
  useEffect(() => {
    if (!activeCourse) {
      setSelectedPkgId("");
      return;
    }
    const firstPkg = activeCourse.linkedPackages?.[0]?.id || "";
    setSelectedPkgId((prev) =>
      activeCourse.linkedPackages?.some((p) => p.id === prev) ? prev : firstPkg
    );
  }, [activeCourse]);

  // 3. Muat Forum / Pengumuman pada paket referral yang terhubung ke kelas aktif
  const fetchDiscussions = useCallback(async () => {
    if (!selectedPkgId) {
      setDiscussions([]);
      return;
    }
    setLoadingChat(true);
    const { data, error } = await supabase
      .from("referral_discussions")
      .select(
        `
        id, message, created_at, user_id,
        profiles ( full_name, username, role )
      `
      )
      .eq("referral_code_id", selectedPkgId)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setDiscussions(data);
    }
    setLoadingChat(false);
  }, [selectedPkgId]);

  useEffect(() => {
    if (activeCourse && activeCourseTab === "forum" && selectedPkgId) {
      fetchDiscussions();
    }
  }, [activeCourse, activeCourseTab, selectedPkgId, fetchDiscussions]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 text-center text-xs text-[var(--text-secondary)]">
        Memuat ruang pengajar...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isStaff) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleCopyCode = (codeText, e) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(codeText);
    setCopiedCode(codeText);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleSendDiscussion = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || !selectedPkgId || !user?.id) return;
    setSendingChat(true);

    const { error } = await supabase.from("referral_discussions").insert({
      referral_code_id: selectedPkgId,
      user_id: user.id,
      message: chatMessage.trim(),
    });

    setSendingChat(false);
    if (error) {
      flash("Gagal mengirim pengumuman: " + error.message, "error");
      return;
    }

    setChatMessage("");
    await fetchDiscussions();
    flash("Pengumuman berhasil dipublikasikan ke forum kelas.");
  };

  const openCourseRoom = (courseId, initialTab = "forum") => {
    setSelectedCourseId(courseId);
    setActiveCourseTab(initialTab);
  };

  // Data turunan khusus untuk kelas yang sedang dibuka (Level 2)
  const courseSubmissions = activeCourse
    ? submissions.filter(
        (s) => s.lessons?.chapters?.courses?.id === activeCourse.id
      )
    : [];
  const coursePendingSubsCount = courseSubmissions.filter(
    (s) => s.status !== "reviewed"
  ).length;

  const courseStudents = useMemo(() => {
    if (!activeCourse) return [];
    const allLessonIds = new Set(
      (activeCourse.chapters || []).flatMap((ch) =>
        (ch.lessons || []).map((l) => l.id)
      )
    );
    const totalLessons = allLessonIds.size;

    const studentMap = new Map();
    enrollments
      .filter((e) => e.course_id === activeCourse.id)
      .forEach((e) => {
        if (!studentMap.has(e.user_id)) {
          const doneCount = lessonProgress.filter(
            (p) => p.user_id === e.user_id && allLessonIds.has(p.lesson_id)
          ).length;
          studentMap.set(e.user_id, {
            id: e.user_id,
            full_name: e.profiles?.full_name || "Peserta",
            username: e.profiles?.username || "",
            joinedAt: e.enrolled_at,
            doneCount,
            totalLessons,
            percent:
              totalLessons > 0
                ? Math.round((doneCount / totalLessons) * 100)
                : 0,
          });
        }
      });

    return Array.from(studentMap.values());
  }, [activeCourse, enrollments, lessonProgress]);

  const courseMentors = useMemo(() => {
    if (!activeCourse) return [];
    const mentorMap = new Map();
    if (activeCourse.teacher?.id) {
      mentorMap.set(activeCourse.teacher.id, {
        ...activeCourse.teacher,
        badge: "Pengajar Utama",
      });
    }
    (activeCourse.linkedPackages || []).forEach((pkg) => {
      (pkg.teachers || []).forEach((t) => {
        if (t?.id && !mentorMap.has(t.id)) {
          mentorMap.set(t.id, {
            ...t,
            badge: `Mentor ${pkg.code}`,
          });
        }
      });
    });
    return Array.from(mentorMap.values());
  }, [activeCourse]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      {/* NOTIFIKASI TOAST */}
      {statusToast.text && (
        <div
          className={`mb-5 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            statusToast.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {statusToast.text}
        </div>
      )}

      {/* ================================================================= */}
      {/* LEVEL 1: BERANDA KELAS SAYA (TAMPILAN DEPAN ALA GOOGLE CLASSROOM) */}
      {/* ================================================================= */}
      {!activeCourse ? (
        <div className="space-y-6">
          {/* Header Ringkas */}
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-center dark:border-white/10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
                <GraduationCap className="h-4 w-4" />
                <span>Ruang Pengajar</span>
              </div>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Kelas yang Kamu Ampu ({myCourses.length})
              </h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Pilih salah satu kelas di bawah untuk mengirim pengumuman,
                menilai tugas siswa, atau memantau progres peserta.
              </p>
            </div>

            <Link
              to="/admin"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold transition hover:border-amber-500 dark:border-white/10 dark:bg-[#111216]"
            >
              <ShieldCheck className="h-4 w-4 text-amber-500" />
              <span>
                {isAdmin ? "Studio Admin & Kurikulum" : "Edit Materi & Kuis"}
              </span>
            </Link>
          </div>

          {loadingPage ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-white/10 dark:bg-[#111216]"
                />
              ))}
            </div>
          ) : myCourses.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-14 text-center dark:border-white/10 dark:bg-[#111216]">
              <BookOpen className="mx-auto h-9 w-9 text-amber-500 opacity-75" />
              <p className="mt-3 text-base font-bold">
                Belum ada kelas yang ditugaskan
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                Kamu belum terdaftar sebagai pengajar pada kelas maupun paket
                kode referral mana pun.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myCourses.map((course) => {
                const totalChapters = course.chapters?.length || 0;
                const totalLessons = (course.chapters || []).reduce(
                  (acc, ch) => acc + (ch.lessons?.length || 0),
                  0
                );
                const studentCount = new Set(
                  enrollments
                    .filter((e) => e.course_id === course.id)
                    .map((e) => e.user_id)
                ).size;
                const pendingCount = submissions.filter(
                  (s) =>
                    s.lessons?.chapters?.courses?.id === course.id &&
                    s.status !== "reviewed"
                ).length;

                return (
                  <article
                    key={course.id}
                    onClick={() => openCourseRoom(course.id, "forum")}
                    className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-xl dark:border-white/10 dark:bg-[#111216]"
                  >
                    <div>
                      {/* Banner Cover Kelas */}
                      <div className="relative h-36 bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950/60">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <BookOpen className="h-9 w-9 text-amber-400/30" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                        {/* Badge Level & Kode Referral */}
                        <div className="absolute left-3.5 right-3.5 top-3 flex flex-wrap items-center justify-between gap-1.5">
                          <span className="rounded-full bg-stone-950/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-md">
                            {course.level}
                          </span>

                          {course.linkedPackages?.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-stone-950/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300 backdrop-blur-md">
                              <Ticket className="h-2.5 w-2.5" />
                              <span>{course.linkedPackages[0].code}</span>
                            </span>
                          )}
                        </div>

                        {/* Judul Kelas di atas Banner */}
                        <div className="absolute bottom-3 left-4 right-4">
                          <h2 className="line-clamp-2 text-base font-extrabold leading-snug text-white">
                            {course.title}
                          </h2>
                        </div>
                      </div>

                      {/* Status Tugas & Info Singkat */}
                      <div className="p-5">
                        {pendingCount > 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCourseRoom(course.id, "tugas");
                            }}
                            className="inline-flex w-full cursor-pointer items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                          >
                            <span>{pendingCount} Tugas Perlu Dinilai</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <div className="inline-flex w-full items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Semua tugas sudah dinilai</span>
                          </div>
                        )}

                        <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Users className="h-3.5 w-3.5 text-amber-500" />
                            <span>{studentCount} Peserta</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Layers className="h-3.5 w-3.5 text-amber-500" />
                            <span>
                              {totalChapters} Bab · {totalLessons} Modul
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[var(--border-hairline)] px-5 py-3.5 dark:border-white/10">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                        <span>Masuk ke Ruang Kelas</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ================================================================= */
        /* LEVEL 2: RUANG KELAS TERPADU (4 TAB ALA GOOGLE CLASSROOM)         */
        /* ================================================================= */
        <div className="space-y-6">
          {/* Sub-Navbar Kelas & 4 Tab Utama */}
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pt-4 dark:border-white/10 dark:bg-[#111216]">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCourseId(null)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold transition hover:border-amber-500 dark:border-white/10"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Semua Kelas</span>
                </button>

                <div>
                  <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
                    {activeCourse.title}
                  </h1>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {activeCourse.level} · {courseStudents.length} Peserta ·{" "}
                    {activeCourse.chapters?.length || 0} Bab
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/kelas/${activeCourse.slug}`}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold transition hover:border-amber-500 dark:border-white/10"
                >
                  Pratinjau Halaman Siswa ↗
                </Link>
              </div>
            </div>

            {/* 4 Tab Navigasi Ala Google Classroom */}
            <nav className="-mb-px flex gap-1 overflow-x-auto border-t border-[var(--border-hairline)] pt-1 dark:border-white/10">
              {[
                {
                  id: "forum",
                  label: "Forum & Pengumuman",
                  icon: MessageSquare,
                },
                {
                  id: "tugas",
                  label: "Tugas Siswa",
                  icon: FileCode2,
                  badge:
                    coursePendingSubsCount > 0 ? coursePendingSubsCount : null,
                },
                {
                  id: "materi",
                  label: "Kurikulum & Materi",
                  icon: BookOpen,
                },
                {
                  id: "peserta",
                  label: `Peserta (${courseStudents.length})`,
                  icon: Users,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeCourseTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCourseTab(tab.id)}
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

          {/* === TAB 1: FORUM & PENGUMUMAN (STREAM) === */}
          {activeCourseTab === "forum" && (
            <div className="space-y-6">
              {/* Banner Cover Kelas */}
              <div className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-gradient-to-r from-stone-900 via-[#181512] to-amber-950/60 p-6 sm:p-8 dark:border-white/10">
                {activeCourse.thumbnail_url && (
                  <img
                    src={activeCourse.thumbnail_url}
                    alt={activeCourse.title}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                  />
                )}
                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <Sparkles className="h-3 w-3" />
                    <span>{activeCourse.level}</span>
                  </span>
                  <h2 className="mt-2.5 text-xl font-extrabold text-white sm:text-2xl">
                    {activeCourse.title}
                  </h2>
                  {activeCourse.description && (
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-stone-300">
                      {activeCourse.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Layout 2 Kolom Ala Stream Google Classroom */}
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Sidebar Kiri: Ringkasan & Kode Akses */}
                <aside className="space-y-4 lg:col-span-4">
                  <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-white/10 dark:bg-[#111216]">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                      Ringkasan Kelas
                    </h3>

                    <div className="mt-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-secondary)]">
                          Tugas Perlu Review
                        </span>
                        <span className="font-extrabold text-amber-500">
                          {coursePendingSubsCount} Tugas
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-secondary)]">
                          Total Tugas Masuk
                        </span>
                        <span className="font-bold">
                          {courseSubmissions.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-secondary)]">
                          Peserta Terdaftar
                        </span>
                        <span className="font-bold">
                          {courseStudents.length} Orang
                        </span>
                      </div>
                    </div>

                    {coursePendingSubsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveCourseTab("tugas")}
                        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                      >
                        <span>Periksa Tugas Sekarang</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {activeCourse.linkedPackages?.length > 0 && (
                    <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-white/10 dark:bg-[#111216]">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                        Kode Paket Referral
                      </h3>
                      <div className="mt-3 space-y-2">
                        {activeCourse.linkedPackages.map((pkg) => (
                          <div
                            key={pkg.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs dark:border-white/10"
                          >
                            <div>
                              <p className="font-mono font-extrabold text-amber-500">
                                {pkg.code}
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                {pkg.title}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleCopyCode(pkg.code, e)}
                              className="cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-amber-500"
                              title="Salin kode"
                            >
                              {copiedCode === pkg.code ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </aside>

                {/* Stream Kanan: Input Pengumuman & Linimasa Diskusi */}
                <section className="space-y-4 lg:col-span-8">
                  {activeCourse.linkedPackages?.length > 0 ? (
                    <>
                      <form
                        onSubmit={handleSendDiscussion}
                        className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-white/10 dark:bg-[#111216]"
                      >
                        {activeCourse.linkedPackages.length > 1 && (
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                              Tujuan Paket Forum:
                            </span>
                            <select
                              value={selectedPkgId}
                              onChange={(e) => setSelectedPkgId(e.target.value)}
                              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold focus:outline-none dark:border-white/10"
                            >
                              {activeCourse.linkedPackages.map((pkg) => (
                                <option key={pkg.id} value={pkg.id}>
                                  {pkg.code} — {pkg.title}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <textarea
                          rows={2}
                          value={chatMessage}
                          onChange={(e) => setChatMessage(e.target.value)}
                          placeholder="Umumkan sesuatu atau beri arahan belajar untuk peserta kelas ini..."
                          className="w-full resize-none rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed focus:border-amber-500 focus:outline-none dark:border-white/10"
                        />

                        <div className="mt-3 flex justify-end">
                          <button
                            type="submit"
                            disabled={sendingChat || !chatMessage.trim()}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-amber-500 disabled:opacity-40 dark:bg-amber-400 dark:text-stone-950"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>
                              {sendingChat ? "Mengirim..." : "Posting ke Forum"}
                            </span>
                          </button>
                        </div>
                      </form>

                      {loadingChat ? (
                        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)] dark:border-white/10 dark:bg-[#111216]">
                          Memuat linimasa forum...
                        </div>
                      ) : discussions.length === 0 ? (
                        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)] dark:border-white/10 dark:bg-[#111216]">
                          Belum ada pengumuman atau diskusi di forum kelas ini.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {discussions.map((msg) => {
                            const isMentor =
                              msg.profiles?.role === "teacher" ||
                              msg.profiles?.role === "admin";
                            return (
                              <article
                                key={msg.id}
                                className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-white/10 dark:bg-[#111216]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-extrabold">
                                      {msg.profiles?.full_name || "Pengguna"}
                                    </span>
                                    {isMentor && (
                                      <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                                        Pengajar
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-[var(--text-secondary)]">
                                    {new Date(
                                      msg.created_at
                                    ).toLocaleDateString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>
                                <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed">
                                  {msg.message}
                                </p>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)] dark:border-white/10 dark:bg-[#111216]">
                      Forum diskusi aktif otomatis jika kelas ini ditautkan ke
                      paket kode referral.
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* === TAB 2: TUGAS SISWA (SPLIT-SCREEN ALA GOOGLE CLASSROOM) === */}
          {activeCourseTab === "tugas" && (
            <SubmissionsTab
              submissions={courseSubmissions}
              onRefreshSubmissions={fetchCourseActivityData}
              flash={flash}
            />
          )}

          {/* === TAB 3: KURIKULUM & MATERI (CLASSWORK) === */}
          {activeCourseTab === "materi" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-white/10 dark:bg-[#111216]">
                <div>
                  <h3 className="text-sm font-extrabold">
                    Struktur Bab & Modul Pembelajaran
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Untuk menambah bab, mengedit teks materi, atau menyusun
                    soal kuis, buka editor kurikulum.
                  </p>
                </div>

                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                >
                  <span>Kelola Materi & Kuis</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {(activeCourse.chapters || []).length === 0 ? (
                <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)] dark:border-white/10 dark:bg-[#111216]">
                  Belum ada bab materi di kelas ini.
                </div>
              ) : (
                <div className="space-y-3">
                  {activeCourse.chapters.map((chapter, idx) => (
                    <div
                      key={chapter.id}
                      className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-white/10 dark:bg-[#111216]"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/30 px-5 py-3.5 dark:border-white/10">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider">
                          Bab {idx + 1}: {chapter.title}
                        </h4>
                        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          {chapter.lessons?.length || 0} Modul
                        </span>
                      </div>

                      <ul className="divide-y divide-[var(--border-hairline)] dark:divide-white/10">
                        {(chapter.lessons || []).map((les) => (
                          <li
                            key={les.id}
                            className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                              <span className="font-semibold">{les.title}</span>
                              {les.has_task && (
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                                  Ada Tugas Praktik
                                </span>
                              )}
                            </div>

                            <Link
                              to={`/belajar/${activeCourse.slug}/${les.slug}`}
                              className="text-[11px] font-semibold text-amber-600 hover:underline dark:text-amber-400"
                            >
                              Buka Modul →
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === TAB 4: PESERTA (PEOPLE ALA GOOGLE CLASSROOM) === */}
          {activeCourseTab === "peserta" && (
            <div className="space-y-6">
              {/* Blok Pengajar */}
              <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 dark:border-white/10 dark:bg-[#111216]">
                <h3 className="border-b border-amber-500/40 pb-3 text-sm font-extrabold text-amber-600 dark:text-amber-400">
                  Pengajar ({courseMentors.length})
                </h3>
                {courseMentors.length === 0 ? (
                  <p className="mt-3 text-xs text-[var(--text-secondary)]">
                    Belum ada pengajar yang ditetapkan.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[var(--border-hairline)] dark:divide-white/10">
                    {courseMentors.map((mentor) => (
                      <li
                        key={mentor.id}
                        className="flex items-center justify-between py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold">{mentor.full_name}</p>
                          {mentor.username && (
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              @{mentor.username}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                          {mentor.badge}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Blok Siswa */}
              <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 dark:border-white/10 dark:bg-[#111216]">
                <div className="flex items-center justify-between border-b border-amber-500/40 pb-3">
                  <h3 className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    Peserta Kelas ({courseStudents.length})
                  </h3>
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Progres Belajar
                  </span>
                </div>

                {courseStudents.length === 0 ? (
                  <p className="mt-4 text-xs text-[var(--text-secondary)]">
                    Belum ada peserta yang bergabung di kelas ini.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--border-hairline)] dark:divide-white/10">
                    {courseStudents.map((st) => (
                      <li
                        key={st.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
                      >
                        <div>
                          <p className="font-bold">{st.full_name}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {st.username ? `@${st.username} · ` : ""}
                            Bergabung{" "}
                            {new Date(st.joinedAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-28">
                            <div className="mb-1 flex justify-between text-[10px] text-[var(--text-secondary)]">
                              <span>
                                {st.doneCount}/{st.totalLessons} modul
                              </span>
                              <span className="font-bold">{st.percent}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                              <div
                                className="h-full rounded-full bg-amber-500"
                                style={{ width: `${st.percent}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}