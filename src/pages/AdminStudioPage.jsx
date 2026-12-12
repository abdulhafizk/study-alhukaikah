import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import AdminSubNavbar from "../components/admin/AdminSubNavbar";
import CurriculumTab from "../components/admin/CurriculumTab";
import StudentsTab from "../components/admin/StudentsTab";
import ReferralsTab from "../components/admin/ReferralsTab";
import CouponsTab from "../components/admin/CouponsTab";
import OrdersTab from "../components/admin/OrdersTab";
import SubmissionsTab from "../components/admin/SubmissionsTab";
import DeleteCourseModal from "../components/admin/DeleteCourseModal";

export default function AdminStudioPage() {
  const { user, isAdmin, isTeacher, isStaff } = useAuth();
  const [activeTab, setActiveTab] = useState("curriculum");
  const [billingSubTab, setBillingSubTab] = useState("orders");
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");

  // Data lintas tab
  const [enrollments, setEnrollments] = useState([]);
  const [studentCourseFilter, setStudentCourseFilter] = useState("all");
  const [referrals, setReferrals] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  // Modal hapus kelas
  const [courseToDelete, setCourseToDelete] = useState(null);
  const [deletingCourse, setDeletingCourse] = useState(false);

  const flash = useCallback((msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  }, []);

  const fetchTeachers = useCallback(async () => {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, username, role")
      .in("role", ["teacher", "admin"])
      .order("full_name", { ascending: true });

    if (data) setTeachers(data);
  }, []);

  const fetchCourses = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);

let query = supabase
      .from("courses")
      .select(
        `
        id, slug, title, description, level, thumbnail_url, is_published,
        is_private, invite_code, is_paid, price, discount_price, teacher_id, created_at,
        teacher:profiles!courses_teacher_id_fkey ( id, full_name, username ),
        chapters (
          id, title, order_index,
          lessons (
            id, slug, title, content_md, video_url, thumbnail_url, attachment_url, attachment_name, min_quiz_score, order_index, has_task, task_instruction, is_free_preview
          )
        )
      `
      )
      .order("created_at", { ascending: false });

    // Jika role = teacher (bukan admin), hanya tampilkan kelas yang diampu olehnya
    if (isTeacher && !isAdmin) {
      query = query.eq("teacher_id", user.id);
    }

    const { data, error } = await query;

    if (!error) {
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
  }, [user?.id, isAdmin, isTeacher, selectedCourseId]);

  const fetchEnrollments = useCallback(async () => {
    const { data, error } = await supabase
      .from("enrollments")
      .select(
        `
        id, user_id, course_id, enrolled_at,
        profiles ( full_name, username ),
        courses ( id, title, level, is_paid, teacher_id )
      `
      )
      .order("enrolled_at", { ascending: false });

    if (!error && data) {
      setEnrollments(
        isTeacher && !isAdmin
          ? data.filter((e) => e.courses?.teacher_id === user?.id)
          : data
      );
    }
  }, [isAdmin, isTeacher, user?.id]);

  const fetchReferrals = useCallback(async () => {
    if (!isStaff) return;
    const { data, error } = await supabase
      .from("referral_codes")
      .select(
        `
        *,
        referral_code_courses (
          course_id,
          courses ( id, title )
        ),
        referral_code_teachers (
          teacher_id,
          profiles ( id, full_name, username )
        ),
        referral_redemptions (
          id, user_id, redeemed_at,
          profiles ( id, full_name, username )
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat paket referral:", error.message);
      return;
    }
    if (data) setReferrals(data);
  }, [isStaff]);

  const fetchCoupons = useCallback(async () => {
    if (!isAdmin) return;
    const { data, error } = await supabase
      .from("coupons")
      .select("*, courses ( title )")
      .order("created_at", { ascending: false });

    if (!error && data) setCoupons(data);
  }, [isAdmin]);

  const fetchOrders = useCallback(async () => {
    if (!isAdmin) return;
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
        *,
        profiles ( full_name, username ),
        courses ( title )
      `
      )
      .order("created_at", { ascending: false });

    if (!error && data) setOrders(data);
  }, [isAdmin]);

  const fetchSubmissions = useCallback(async () => {
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        id, repo_or_demo_url, notes, status, feedback, submitted_at,
        profiles ( full_name, username ),
        lessons ( title, chapters ( courses ( title, teacher_id ) ) )
      `
      )
      .order("submitted_at", { ascending: false });

    if (!error && data) {
      setSubmissions(
        isTeacher && !isAdmin
          ? data.filter(
              (s) => s.lessons?.chapters?.courses?.teacher_id === user?.id
            )
          : data
      );
    }
  }, [isAdmin, isTeacher, user?.id]);

  useEffect(() => {
    fetchTeachers();
    fetchCourses();
    fetchEnrollments();
    fetchReferrals();
    fetchCoupons();
    fetchOrders();
    fetchSubmissions();
  }, [
    fetchTeachers,
    fetchCourses,
    fetchEnrollments,
    fetchReferrals,
    fetchCoupons,
    fetchOrders,
    fetchSubmissions,
  ]);

  const handleConfirmDeleteCourse = async (course) => {
    setDeletingCourse(true);
    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("id", course.id);
    setDeletingCourse(false);

    if (error) {
      flash("Gagal menghapus kelas: " + error.message);
      return;
    }

    const remaining = courses.filter((c) => c.id !== course.id);
    if (selectedCourseId === course.id) {
      setSelectedCourseId(remaining[0]?.id || null);
    }

    setCourseToDelete(null);
    await Promise.all([
      fetchCourses(),
      fetchEnrollments(),
      fetchReferrals(),
      fetchCoupons(),
      fetchOrders(),
      fetchSubmissions(),
    ]);
    flash(`Kelas "${course.title}" berhasil dihapus permanen.`);
  };

  const pendingOrdersCount = orders.filter((o) => o.status === "pending").length;
  const pendingSubsCount = submissions.filter(
    (s) => s.status === "pending"
  ).length;

  return (
    <div>
      <AdminSubNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAdmin={isAdmin}
        counts={{
          courses: courses.length,
          enrollments: new Set(enrollments.map((e) => e.user_id)).size,
          referrals: referrals.length,
          coupons: coupons.length,
          orders: orders.length,
          submissions: submissions.length,
        }}
        pendingOrdersCount={pendingOrdersCount}
        pendingSubsCount={pendingSubsCount}
      />

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {statusMsg && (
          <div className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

      <div
        key={`${activeTab}-${billingSubTab}`}
        className="animate-impeccable-content"
      >
        {activeTab === "curriculum" && (
          <CurriculumTab
            courses={courses}
            teachers={teachers}
            isAdmin={isAdmin}
            currentUserId={user?.id}
            selectedCourseId={selectedCourseId}
            setSelectedCourseId={setSelectedCourseId}
            loading={loading}
            enrollments={enrollments}
            onRefreshCourses={fetchCourses}
            onOpenDeleteModal={(course) => setCourseToDelete(course)}
            onViewStudents={(courseId) => {
              setStudentCourseFilter(courseId);
              setActiveTab("students");
            }}
            flash={flash}
          />
        )}

        {activeTab === "students" && (
          <StudentsTab
            courses={courses}
            enrollments={enrollments}
            courseFilter={studentCourseFilter}
            setCourseFilter={setStudentCourseFilter}
            onRefreshEnrollments={fetchEnrollments}
            flash={flash}
          />
        )}

        {activeTab === "referrals" && isAdmin && (
          <ReferralsTab
            courses={courses}
            teachers={teachers}
            referrals={referrals}
            onRefresh={() => Promise.all([fetchReferrals(), fetchEnrollments()])}
            flash={flash}
          />
        )}

        {activeTab === "billing" && isAdmin && (
          <div className="space-y-6">
            {/* Switcher Sub-Tab Transaksi & Kupon Diskon */}
            <div className="inline-flex rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setBillingSubTab("orders")}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                  billingSubTab === "orders"
                    ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Transaksi Masuk ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setBillingSubTab("coupons")}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
                  billingSubTab === "coupons"
                    ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Kupon Diskon ({coupons.length})
              </button>
            </div>

            {billingSubTab === "orders" ? (
              <OrdersTab
                orders={orders}
                onOrderUpdated={() =>
                  Promise.all([fetchOrders(), fetchCoupons(), fetchEnrollments()])
                }
                flash={flash}
              />
            ) : (
              <CouponsTab
                courses={courses}
                coupons={coupons}
                onRefreshCoupons={fetchCoupons}
                flash={flash}
              />
            )}
          </div>
        )}

        {activeTab === "submissions" && (
          <SubmissionsTab
            submissions={submissions}
            onRefreshSubmissions={fetchSubmissions}
            flash={flash}
          />
        )}
        </div>
      </div>

      <DeleteCourseModal
        course={courseToDelete}
        studentCount={
          courseToDelete
            ? enrollments.filter((e) => e.course_id === courseToDelete.id)
                .length
            : 0
        }
        deleting={deletingCourse}
        onClose={() => setCourseToDelete(null)}
        onConfirm={handleConfirmDeleteCourse}
      />
    </div>
  );
}