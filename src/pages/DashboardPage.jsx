import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCode2,
  ArrowRight,
  Sparkles,
  PlayCircle,
  Award,
  AlertCircle,
  Lock,
  UserCheck,
  Pencil,
  Ticket,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatRupiah } from "../utils/billing";
import EditProfileModal from "../components/EditProfileModal";

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("courses");
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // State Klaim Kode Referral
  const [referralInput, setReferralInput] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [referralFeedback, setReferralFeedback] = useState({
    type: "",
    text: "",
  });

  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [recommendedCourses, setRecommendedCourses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({
    totalCourses: 0,
    completedCourses: 0,
    completedLessons: 0,
    totalLessons: 0,
  });

  useEffect(() => {
    if (searchParams.get("editProfile") === "1") {
      setIsEditProfileOpen(true);
      searchParams.delete("editProfile");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      setLoading(false);
      return;
    }

    setUser(authUser);

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    setProfile(profileData);

    const { data: enrollData } = await supabase
      .from("enrollments")
      .select(
        `
        id, enrolled_at,
        courses (
          id, slug, title, description, level, thumbnail_url, is_paid,
          chapters (
            id, title, order_index,
            lessons ( id, slug, title, order_index )
          )
        )
      `
      )
      .eq("user_id", authUser.id)
      .order("enrolled_at", { ascending: false });

    const { data: progressData } = await supabase
      .from("lesson_progress")
      .select("lesson_id, completed_at")
      .eq("user_id", authUser.id);

    const completedSet = new Set(
      (progressData || []).map((p) => p.lesson_id)
    );

    let sumCompletedCourses = 0;
    let sumCompletedLessons = 0;
    let sumTotalLessons = 0;

    const normalizedCourses = (enrollData || [])
      .filter((item) => item.courses)
      .map((item) => {
        const course = item.courses;
        const sortedChapters = (course.chapters || [])
          .sort((a, b) => a.order_index - b.order_index)
          .map((ch) => ({
            ...ch,
            lessons: (ch.lessons || []).sort(
              (a, b) => a.order_index - b.order_index
            ),
          }));

        const allLessons = sortedChapters.flatMap((ch) =>
          ch.lessons.map((les) => ({ ...les, chapterTitle: ch.title }))
        );

        const doneCount = allLessons.filter((l) =>
          completedSet.has(l.id)
        ).length;
        const totalCount = allLessons.length;
        const percentage =
          totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

        const nextLesson =
          allLessons.find((l) => !completedSet.has(l.id)) ||
          allLessons[0] ||
          null;

        if (totalCount > 0 && doneCount === totalCount) {
          sumCompletedCourses += 1;
        }
        sumCompletedLessons += doneCount;
        sumTotalLessons += totalCount;

        return {
          enrollmentId: item.id,
          enrolledAt: item.enrolled_at,
          ...course,
          doneCount,
          totalCount,
          percentage,
          nextLesson,
        };
      });

    setEnrolledCourses(normalizedCourses);
    setStats({
      totalCourses: normalizedCourses.length,
      completedCourses: sumCompletedCourses,
      completedLessons: sumCompletedLessons,
      totalLessons: sumTotalLessons,
    });

    if (normalizedCourses.length === 0) {
      const { data: catalogData } = await supabase
        .from("courses")
        .select(
          "id, slug, title, description, level, thumbnail_url, is_paid, price, discount_price, is_private"
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(3);

      setRecommendedCourses(catalogData || []);
    }

    const { data: orderData } = await supabase
      .from("orders")
      .select("*, courses ( title, slug )")
      .eq("user_id", authUser.id)
      .order("created_at", { ascending: false });

    setOrders(orderData || []);

    const { data: subData } = await supabase
      .from("submissions")
      .select(
        `
        id, repo_or_demo_url, status, feedback, submitted_at,
        lessons ( title, chapters ( courses ( title ) ) )
      `
      )
      .eq("user_id", authUser.id)
      .order("submitted_at", { ascending: false });

    setSubmissions(subData || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleRedeemReferral = async (e) => {
    e.preventDefault();
    if (!referralInput.trim()) return;
    setRedeeming(true);
    setReferralFeedback({ type: "", text: "" });

    const { data, error } = await supabase.rpc("redeem_referral_code", {
      input_code: referralInput.trim(),
    });

    setRedeeming(false);

    if (error) {
      setReferralFeedback({ type: "error", text: error.message });
      return;
    }

    setReferralInput("");
    setReferralFeedback({
      type: "success",
      text: `Berhasil bergabung ke paket "${data.title}" (${data.enrolled_courses} kelas baru terbuka).`,
    });
    await fetchDashboardData();
  };

  const continueCourse =
    enrolledCourses.find((c) => c.percentage < 100 && c.nextLesson) || null;

  const pendingOrdersCount = orders.filter((o) => o.status === "pending").length;
  const displayName =
    profile?.full_name || user?.email?.split("@")[0] || "Peserta";

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
{/* BANNER HEADER & RINGKASAN STATISTIK (GAYA EXECUTIVE CARD) */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#111216]">
        {/* Ambient Glow halus di latar belakang */}
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />

        {/* Baris Atas: Judul Kiri & Tombol Aksi Kanan */}
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Dashboard Belajar Peserta</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Halo, {displayName}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Pantau progres modul yang sedang kamu pelajari, klaim kode paket
              kelas khusus, dan lanjutkan latihanmu.
            </p>

            {/* Form Klaim Kode Referral Ringkas */}
            <form
              onSubmit={handleRedeemReferral}
              className="mt-4 flex max-w-md items-center gap-2"
            >
              <div className="relative flex-1">
                <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-600 dark:text-amber-400" />
                <input
                  type="text"
                  value={referralInput}
                  onChange={(e) =>
                    setReferralInput(e.target.value.toUpperCase())
                  }
                  placeholder="Masukkan kode referral..."
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 font-mono text-xs uppercase focus:border-amber-500 focus:outline-none dark:border-white/10 dark:bg-white/[0.03]"
                />
              </div>
              <button
                type="submit"
                disabled={redeeming || !referralInput.trim()}
                className="shrink-0 cursor-pointer rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.28)] transition hover:bg-amber-500 disabled:opacity-40 dark:bg-amber-400 dark:text-stone-950"
              >
                {redeeming ? "..." : "Klaim Kode"}
              </button>
            </form>

            {referralFeedback.text && (
              <p
                className={`mt-2 text-xs font-medium ${
                  referralFeedback.type === "error"
                    ? "text-rose-500"
                    : "text-emerald-500"
                }`}
              >
                {referralFeedback.text}
              </p>
            )}
          </div>

          {/* Tombol Aksi Kanan (Sejajar seperti tombol di gambar referensi) */}
          <div className="flex flex-wrap items-center gap-2.5">
            {profile?.username && (
              <Link
                to={`/users/${profile.username}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Profil Publik (@{profile.username})</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsEditProfileOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>
                {profile?.username ? "Edit Profil" : "Lengkapi Profil"}
              </span>
            </button>
          </div>
        </div>

        {/* Baris Bawah: 4 Kolom Statistik dengan Pembatas Vertikal (seperti gambar 2) */}
        <div className="relative mt-7 grid grid-cols-2 gap-y-5 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-4 sm:divide-x sm:divide-[var(--border-hairline)] dark:border-white/10 dark:sm:divide-white/10">
          <div className="pr-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Kelas Diikuti</span>
              <BookOpen className="h-4 w-4 text-[var(--text-secondary)]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight">
              {stats.totalCourses}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Program aktif terdaftar
            </p>
          </div>

          <div className="pl-4 sm:px-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Kelas Tamat</span>
              <Award className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400">
              {stats.completedCourses}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Selesai 100% kurikulum
            </p>
          </div>

          <div className="pr-4 sm:px-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Modul Selesai</span>
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400">
              {stats.completedLessons}
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                /{stats.totalLessons}
              </span>
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Total materi dipelajari
            </p>
          </div>

          <div className="pl-4 sm:pl-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Tugas Proyek</span>
              <FileCode2 className="h-4 w-4 text-sky-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-sky-600 dark:text-sky-400">
              {submissions.filter((s) => s.status === "reviewed").length}
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                /{submissions.length}
              </span>
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Proyek lulus review
            </p>
          </div>
        </div>

        {/* Kartu Lanjutkan Belajar */}
        {continueCourse && (
          <div className="relative mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:px-5">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Lanjutkan Belajar · {continueCourse.percentage}% Selesai
              </span>
              <h2 className="text-sm font-bold">{continueCourse.title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Berikutnya:{" "}
                <strong className="text-[var(--text-primary)]">
                  {continueCourse.nextLesson.title}
                </strong>{" "}
                ({continueCourse.nextLesson.chapterTitle})
              </p>
            </div>

            <Link
              to={`/belajar/${continueCourse.slug}/${continueCourse.nextLesson.slug}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.3)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
            >
              <PlayCircle className="h-4 w-4" />
              <span>Lanjutkan Modul</span>
            </Link>
          </div>
        )}
      </section>

      {/* NAVIGASI TAB DASHBOARD PESERTA */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("courses")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeTab === "courses"
                ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Kelas Saya ({enrolledCourses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeTab === "orders"
                ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Transaksi ({orders.length})</span>
            {pendingOrdersCount > 0 && (
              <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                {pendingOrdersCount} Pending
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("submissions")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeTab === "submissions"
                ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>Tugas Proyek ({submissions.length})</span>
          </button>
        </div>

        <Link
          to="/"
          className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
        >
          + Jelajahi Katalog Kelas
        </Link>
      </div>

      {/* KONTEN TAB */}
      <div className="mt-6">
        {loading ? (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
            Memuat data belajarmu...
          </div>
        ) : activeTab === "courses" ? (
          enrolledCourses.length === 0 ? (
            <div className="space-y-8">
              <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-amber-600 dark:text-amber-400" />
                <h2 className="mt-3 text-base font-bold">
                  Kamu belum mengambil kelas apa pun
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                  Pilih kelas dari katalog untuk mulai belajar, atau masukkan
                  Kode Referral di atas jika kamu mengikuti program kelas khusus.
                </p>
                <Link
                  to="/"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-700 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
                >
                  <span>Lihat Semua Katalog Kelas</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recommendedCourses.length > 0 && (
                <div>
                  <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                    Rekomendasi Kelas Terbaru
                  </h3>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {recommendedCourses.map((rc) => (
                      <Link
                        key={rc.id}
                        to={`/kelas/${rc.slug}`}
                        className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-amber-600"
                      >
                        <div>
                          <div className="relative h-36 bg-[var(--bg-subtle)]">
                            {rc.thumbnail_url ? (
                              <img
                                src={rc.thumbnail_url}
                                alt={rc.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <BookOpen className="h-8 w-8 opacity-25" />
                              </div>
                            )}
                            {rc.is_private && (
                              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-stone-950/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                <Lock className="h-2.5 w-2.5" />
                                <span>Privat</span>
                              </span>
                            )}
                          </div>
                          <div className="p-5">
                            <div className="flex items-center justify-between text-[11px] font-semibold">
                              <span className="text-[var(--text-secondary)]">
                                {rc.level}
                              </span>
                              <span className="text-amber-700 dark:text-amber-400">
                                {rc.is_paid
                                  ? formatRupiah(rc.discount_price || rc.price)
                                  : "Gratis"}
                              </span>
                            </div>
                            <h4 className="mt-1.5 line-clamp-2 text-sm font-bold group-hover:text-amber-700 dark:group-hover:text-amber-400">
                              {rc.title}
                            </h4>
                          </div>
                        </div>
                        <div className="border-t border-[var(--border-hairline)] px-5 py-3 text-xs font-semibold text-amber-700 dark:text-amber-400">
                          Lihat Silabus →
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {enrolledCourses.map((course) => {
                const isCompleted =
                  course.totalCount > 0 && course.percentage === 100;

                return (
                  <article
                    key={course.enrollmentId}
                    className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-amber-600/60"
                  >
                    <div>
                      <div className="relative h-36 bg-[var(--bg-subtle)]">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <BookOpen className="h-8 w-8 opacity-25" />
                          </div>
                        )}

                        {isCompleted && (
                          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold text-white shadow">
                            <Award className="h-3 w-3" />
                            <span>Selesai 100%</span>
                          </span>
                        )}
                      </div>

                      <div className="p-5">
                        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          {course.level}
                        </span>
                        <h3 className="mt-1 line-clamp-2 text-sm font-bold">
                          {course.title}
                        </h3>

                        <div className="mt-4">
                          <div className="mb-1.5 flex items-center justify-between text-[11px]">
                            <span className="text-[var(--text-secondary)]">
                              {course.doneCount} dari {course.totalCount} modul
                            </span>
                            <span className="font-bold text-amber-700 dark:text-amber-400">
                              {course.percentage}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isCompleted ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                              style={{ width: `${course.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[var(--border-hairline)] p-4">
                      {course.nextLesson ? (
                        <Link
                          to={`/belajar/${course.slug}/${course.nextLesson.slug}`}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 dark:bg-amber-400 dark:text-stone-950"
                        >
                          <span>
                            {isCompleted ? "Ulas Kembali" : "Lanjutkan Belajar"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <Link
                          to={`/kelas/${course.slug}`}
                          className="flex w-full items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold"
                        >
                          Lihat Detail Kelas
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : activeTab === "orders" ? (
          orders.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
              Belum ada riwayat pembelian kelas berbayar.
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                        {ord.invoice_code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          ord.status === "paid"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : ord.status === "rejected"
                              ? "bg-red-500/15 text-red-700 dark:text-red-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {ord.status === "paid" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : ord.status === "rejected" ? (
                          <AlertCircle className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        <span>
                          {ord.status === "paid"
                            ? "Lunas"
                            : ord.status === "rejected"
                              ? "Ditolak"
                              : "Menunggu Verifikasi"}
                        </span>
                      </span>
                    </div>

                    <h3 className="mt-1 text-sm font-bold">
                      {ord.courses?.title || "Kelas Premium"}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Nominal:{" "}
                      <strong className="text-[var(--text-primary)]">
                        {formatRupiah(ord.final_amount)}
                      </strong>{" "}
                      ·{" "}
                      {new Date(ord.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  {ord.courses?.slug && (
                    <Link
                      to={`/kelas/${ord.courses.slug}`}
                      className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-semibold hover:border-amber-600"
                    >
                      {ord.status === "paid" ? "Buka Kelas" : "Cek Invoice"}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )
        ) : submissions.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
            Kamu belum mengumpulkan tugas proyek apa pun.
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          sub.status === "reviewed"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {sub.status === "reviewed"
                          ? "Lulus Review"
                          : "Menunggu Review"}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {sub.lessons?.chapters?.courses?.title}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold">
                      {sub.lessons?.title}
                    </h3>
                  </div>

                  <a
                    href={sub.repo_or_demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-1.5 text-xs font-semibold hover:border-amber-600"
                  >
                    Lihat Link Karya ↗
                  </a>
                </div>

                {sub.feedback && (
                  <div className="mt-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                    <strong>Catatan Mentor:</strong> {sub.feedback}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL EDIT PROFIL PUBLIK */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        userId={user?.id}
        initialProfile={profile}
        onClose={() => setIsEditProfileOpen(false)}
        onSaved={fetchDashboardData}
      />
    </div>
  );
}
