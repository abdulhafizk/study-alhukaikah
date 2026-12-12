import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import SubmissionsTab from "../components/admin/SubmissionsTab";
import TeacherCourseGrid from "../components/teacher/TeacherCourseGrid";
import CourseRoomHeader from "../components/teacher/CourseRoomHeader";
import CourseForumTab from "../components/teacher/CourseForumTab";
import CourseCurriculumTab from "../components/teacher/CourseCurriculumTab";
import CoursePeopleTab from "../components/teacher/CoursePeopleTab";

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

  // 2. Muat Tugas (Submissions), Peserta (Enrollments), dan Progres Belajar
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

      {!activeCourse ? (
        <div key="course-grid" className="animate-impeccable-content">
          <TeacherCourseGrid
            myCourses={myCourses}
            enrollments={enrollments}
            submissions={submissions}
            loadingPage={loadingPage}
            isAdmin={isAdmin}
            onOpenCourseRoom={openCourseRoom}
          />
        </div>
      ) : (
        <div
          key={`course-room-${selectedCourseId}`}
          className="animate-impeccable-content space-y-6"
        >
          <CourseRoomHeader
            course={activeCourse}
            studentCount={courseStudents.length}
            pendingSubsCount={coursePendingSubsCount}
            activeTab={activeCourseTab}
            onSelectTab={setActiveCourseTab}
            onBack={() => setSelectedCourseId(null)}
          />

          <div key={activeCourseTab} className="animate-impeccable-content">
          {activeCourseTab === "forum" && (
            <CourseForumTab
              course={activeCourse}
              pendingSubsCount={coursePendingSubsCount}
              totalSubsCount={courseSubmissions.length}
              studentCount={courseStudents.length}
              selectedPkgId={selectedPkgId}
              onSelectPkgId={setSelectedPkgId}
              discussions={discussions}
              loadingChat={loadingChat}
              chatMessage={chatMessage}
              onChatMessageChange={setChatMessage}
              sendingChat={sendingChat}
              onSendDiscussion={handleSendDiscussion}
              onGoToTasks={() => setActiveCourseTab("tugas")}
            />
          )}

          {activeCourseTab === "tugas" && (
            <SubmissionsTab
              submissions={courseSubmissions}
              onRefreshSubmissions={fetchCourseActivityData}
              flash={flash}
            />
          )}

          {activeCourseTab === "materi" && (
            <CourseCurriculumTab course={activeCourse} />
          )}

          {activeCourseTab === "peserta" && (
            <CoursePeopleTab
              mentors={courseMentors}
              students={courseStudents}
            />
          )}
          </div>
        </div>
      )}
    </div>
  );
}