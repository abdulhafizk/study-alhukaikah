import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCode2,
  GraduationCap,
  Layers,
  Lock,
  PlayCircle,
  Send,
  Tag,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import {
  calculateCouponDiscount,
  formatRupiah,
  getEffectiveCoursePrice,
} from "../utils/billing";

export default function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  // Kode undangan (kelas privat)
  const [inviteInput, setInviteInput] = useState("");

  // State Kupon & Pembayaran Kelas Berbayar
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponFeedback, setCouponFeedback] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [pendingOrder, setPendingOrder] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadDetail = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("courses")
        .select(
          `
          id, slug, title, description, level, thumbnail_url, is_published,
          is_private, invite_code, is_paid, price, discount_price,
          teacher:profiles!courses_teacher_id_fkey ( id, full_name, username, avatar_url ),
          chapters (
            id, title, order_index,
            lessons (
              id, slug, title, order_index, has_task, is_free_preview, video_url
            )
          )
        `
        )
        .eq("slug", slug)
        .single();

      if (!isMounted) return;

      if (error || !data) {
        setCourse(null);
        setLoading(false);
        return;
      }

      const normalized = {
        ...data,
        chapters: (data.chapters || [])
          .sort((a, b) => a.order_index - b.order_index)
          .map((ch) => ({
            ...ch,
            lessons: (ch.lessons || []).sort(
              (a, b) => a.order_index - b.order_index
            ),
          })),
      };
      setCourse(normalized);

      if (user?.id) {
        const [{ data: enroll }, { data: progress }, { data: existingOrder }] =
          await Promise.all([
            supabase
              .from("enrollments")
              .select("id")
              .eq("user_id", user.id)
              .eq("course_id", data.id)
              .maybeSingle(),
            supabase
              .from("lesson_progress")
              .select("lesson_id")
              .eq("user_id", user.id)
              .eq("is_completed", true),
            supabase
              .from("orders")
              .select("*")
              .eq("user_id", user.id)
              .eq("course_id", data.id)
              .eq("status", "pending")
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle(),
          ]);

        if (isMounted) {
          setIsEnrolled(Boolean(enroll));
          setCompletedIds(
            new Set((progress || []).map((item) => item.lesson_id))
          );
          setPendingOrder(existingOrder || null);
          setProofUrl(existingOrder?.payment_proof_url || "");
        }
      } else {
        setIsEnrolled(false);
        setCompletedIds(new Set());
        setPendingOrder(null);
      }

      if (isMounted) setLoading(false);
    };

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [slug, user?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 text-center text-xs text-[var(--text-secondary)]">
        Memuat silabus kelas...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 text-center">
        <p className="text-sm font-semibold">Kelas tidak ditemukan.</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Katalog</span>
        </Link>
      </div>
    );
  }

  const allLessons = course.chapters.flatMap((ch) => ch.lessons);
  const firstLesson = allLessons[0];
  const nextUncompletedLesson =
    allLessons.find((les) => !completedIds.has(les.id)) || firstLesson;

  const basePrice = getEffectiveCoursePrice(course);
  const couponResult = appliedCoupon
    ? calculateCouponDiscount(appliedCoupon, basePrice, course.id)
    : null;
  const discountAmount = couponResult?.valid ? couponResult.discount : 0;
  const finalPrice = couponResult?.valid ? couponResult.finalPrice : basePrice;

  const handleApplyCoupon = async () => {
    const code = couponCodeInput.trim().toUpperCase();
    if (!code) return;

    setCheckingCoupon(true);
    setCouponFeedback("");

    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .ilike("code", code)
      .maybeSingle();

    setCheckingCoupon(false);

    if (error || !data) {
      setAppliedCoupon(null);
      setCouponFeedback("Kode kupon tidak ditemukan.");
      return;
    }

    const check = calculateCouponDiscount(data, basePrice, course.id);
    if (!check.valid) {
      setAppliedCoupon(null);
      setCouponFeedback(check.message);
      return;
    }

    setAppliedCoupon(data);
    setCouponFeedback(check.message);
  };

  const validateInviteCodeIfNeeded = () => {
    if (!isEnrolled && course.is_private) {
      const expected = (course.invite_code || "").trim().toUpperCase();
      const entered = inviteInput.trim().toUpperCase();
      if (!expected || entered !== expected) {
        alert(
          "Kode undangan kelas tidak valid. Hubungi pengajar untuk mendapatkan kode akses."
        );
        return false;
      }
    }
    return true;
  };

  const handleStartFreeOrZeroOrder = async () => {
    if (!firstLesson) return;

    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/kelas/${course.slug}` } });
      return;
    }

    if (!validateInviteCodeIfNeeded()) return;

    if (!isEnrolled) {
      setEnrolling(true);

      // Jika kelas berbayar namun setelah kupon diskon 100% menjadi Rp 0
      if (course.is_paid && finalPrice === 0 && appliedCoupon) {
        const invoiceCode = `INV-${Date.now().toString().slice(-6)}`;
        const { error: orderErr } = await supabase.from("orders").insert({
          invoice_code: invoiceCode,
          user_id: user.id,
          course_id: course.id,
          coupon_code: appliedCoupon.code,
          original_amount: basePrice,
          discount_amount: discountAmount,
          final_amount: 0,
          payment_method: "Kupon 100%",
          status: "paid",
          paid_at: new Date().toISOString(),
        });

        setEnrolling(false);
        if (orderErr) {
          alert("Gagal memproses kupon gratis: " + orderErr.message);
          return;
        }
        setIsEnrolled(true);
      } else {
        const { error } = await supabase.from("enrollments").insert({
          user_id: user.id,
          course_id: course.id,
        });
        setEnrolling(false);

        if (error && error.code !== "23505") {
          alert("Gagal mendaftar kelas: " + error.message);
          return;
        }
        setIsEnrolled(true);
      }
    }

    const targetLesson = nextUncompletedLesson || firstLesson;
    navigate(`/belajar/${course.slug}/${targetLesson.slug}`);
  };

  const handleCreatePaidOrder = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/kelas/${course.slug}` } });
      return;
    }
    if (!validateInviteCodeIfNeeded()) return;

    setSubmittingOrder(true);
    const invoiceCode = `INV-${Date.now().toString().slice(-6)}`;

    const { data, error } = await supabase
      .from("orders")
      .insert({
        invoice_code: invoiceCode,
        user_id: user.id,
        course_id: course.id,
        coupon_code: appliedCoupon ? appliedCoupon.code : null,
        original_amount: basePrice,
        discount_amount: discountAmount,
        final_amount: finalPrice,
        payment_proof_url: proofUrl.trim() || null,
        status: "pending",
      })
      .select()
      .single();

    setSubmittingOrder(false);
    if (error) {
      alert("Gagal membuat pesanan kelas: " + error.message);
      return;
    }
    setPendingOrder(data);
  };

  const handleUpdateOrderProof = async (e) => {
    e.preventDefault();
    if (!pendingOrder || !proofUrl.trim()) return;

    setSubmittingOrder(true);
    const { data, error } = await supabase
      .from("orders")
      .update({ payment_proof_url: proofUrl.trim() })
      .eq("id", pendingOrder.id)
      .select()
      .single();

    setSubmittingOrder(false);
    if (!error && data) {
      setPendingOrder(data);
      alert("Bukti pembayaran diperbarui. Menunggu verifikasi admin.");
    }
  };

  const showPaidCheckoutBox =
    course.is_paid && !isEnrolled && finalPrice > 0;

  return (
    <article className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-5">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold transition hover:-translate-x-0.5 hover:border-amber-600/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Katalog</span>
        </Link>

        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
          Silabus · {course.level}
          {course.is_private ? " · Privat" : ""}
        </span>
      </div>

      {/* Header Silabus & Panel Akses / Pembayaran */}
      <header className="animate-impeccable-rise mt-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 lg:col-span-7">
            <h1 className="text-2xl font-extrabold tracking-[-0.025em] sm:text-4xl">
              {course.title}
            </h1>
            <p className="max-w-[65ch] text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              {course.description ||
                "Kurikulum terstruktur dengan materi bacaan, contoh kode, dan latihan praktik."}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs tabular-nums text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span>{course.chapters.length} Bab</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span>{allLessons.length} Modul Materi</span>
              </span>
            </div>

            {/* Badge Pengajar / Teacher */}
            {course.teacher?.full_name && (
              <div className="pt-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs">
                  <GraduationCap className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <span className="text-[var(--text-secondary)]">Pengajar:</span>
                  {course.teacher.username ? (
                    <Link
                      to={`/users/${course.teacher.username}`}
                      className="font-bold text-amber-700 hover:underline dark:text-amber-400"
                    >
                      {course.teacher.full_name}
                    </Link>
                  ) : (
                    <strong className="font-bold">
                      {course.teacher.full_name}
                    </strong>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Box Akses / Checkout & Kupon */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 lg:col-span-5">
            {isEnrolled ? (
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Kamu Sudah Terdaftar</span>
                </span>
                <button
                  type="button"
                  disabled={!firstLesson}
                  onClick={handleStartFreeOrZeroOrder}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-700 px-6 py-3 text-xs font-bold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
                >
                  <span>Lanjutkan Belajar</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Harga */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Biaya Akses Kelas
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold">
                      {formatRupiah(finalPrice)}
                    </span>
                    {course.is_paid && finalPrice < Number(course.price) && (
                      <span className="text-xs text-[var(--text-secondary)] line-through">
                        {formatRupiah(course.price)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Input Kode Undangan jika Privat */}
                {course.is_private && isAuthenticated && (
                  <input
                    type="text"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    placeholder="Kode Undangan Kelas Privat"
                    className="w-full rounded-xl border border-amber-500/40 bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold uppercase tracking-widest focus:border-amber-600 focus:outline-none"
                  />
                )}

                {/* Input Kupon Diskon jika Kelas Berbayar */}
                {course.is_paid && isAuthenticated && !pendingOrder && (
                  <div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                        <input
                          type="text"
                          value={couponCodeInput}
                          onChange={(e) => setCouponCodeInput(e.target.value)}
                          placeholder="Kode kupon diskon..."
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs uppercase focus:border-amber-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={checkingCoupon || !couponCodeInput.trim()}
                        onClick={handleApplyCoupon}
                        className="cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:border-amber-600 disabled:opacity-50"
                      >
                        {checkingCoupon ? "..." : "Pakai"}
                      </button>
                    </div>
                    {couponFeedback && (
                      <p
                        className={`mt-1.5 text-[11px] font-medium ${
                          couponResult?.valid
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {couponFeedback}
                      </p>
                    )}
                  </div>
                )}

                {/* Tombol / Form Pembayaran */}
                {!isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleStartFreeOrZeroOrder}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-700 px-6 py-3 text-xs font-bold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
                  >
                    <span>Masuk untuk Daftar Kelas</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : !showPaidCheckoutBox ? (
                  <button
                    type="button"
                    disabled={!firstLesson || enrolling}
                    onClick={handleStartFreeOrZeroOrder}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-700 px-6 py-3 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                  >
                    <span>
                      {!firstLesson
                        ? "Materi Belum Tersedia"
                        : enrolling
                          ? "Memproses..."
                          : "Daftar & Mulai Belajar Gratis"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : pendingOrder ? (
                  <form
                    onSubmit={handleUpdateOrderProof}
                    className="space-y-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                      <Clock className="h-4 w-4" />
                      <span>Menunggu Verifikasi ({pendingOrder.invoice_code})</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Total tagihan:{" "}
                      <strong>{formatRupiah(pendingOrder.final_amount)}</strong>.
                      Silakan transfer ke rekening/QRIS pengajar lalu tempel
                      link bukti transfer di bawah ini:
                    </p>
                    <input
                      type="url"
                      required
                      value={proofUrl}
                      onChange={(e) => setProofUrl(e.target.value)}
                      placeholder="Link gambar bukti transfer (Google Drive / Imgur)"
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Kirim / Perbarui Bukti Bayar</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleCreatePaidOrder} className="space-y-2.5">
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-[11px] text-[var(--text-secondary)]">
                      Transfer ke <strong>BSI / BCA / QRIS Al-Hukaikah</strong>{" "}
                      sebesar <strong>{formatRupiah(finalPrice)}</strong>, lalu
                      lampirkan link bukti bayar (bisa menyusul).
                    </div>
                    <input
                      type="url"
                      value={proofUrl}
                      onChange={(e) => setProofUrl(e.target.value)}
                      placeholder="Link Bukti Transfer (opsional saat buat invoice)"
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!firstLesson || submittingOrder}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-700 px-6 py-3 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                    >
                      <span>
                        {submittingOrder
                          ? "Membuat Invoice..."
                          : `Beli Kelas (${formatRupiah(finalPrice)})`}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Daftar Bab & Modul */}
      <section className="mt-8 space-y-5">
        <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
          Struktur Kurikulum
        </h2>

        {course.chapters.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
            Belum ada bab yang ditambahkan pada kelas ini.
          </div>
        ) : (
          course.chapters.map((chapter, chIdx) => (
            <div
              key={chapter.id}
              className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-6 py-4">
                <p className="text-xs font-bold sm:text-sm">
                  {String(chIdx + 1).padStart(2, "0")}. {chapter.title}
                </p>
              </div>

              <ul className="divide-y divide-[var(--border-hairline)]">
                {chapter.lessons.map((lesson) => {
                  const done = completedIds.has(lesson.id);
                  const canOpen = isEnrolled || lesson.is_free_preview;

                  return (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between gap-4 px-6 py-3.5 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : canOpen ? (
                          <PlayCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                        )}

                        {canOpen ? (
                          <Link
                            to={`/belajar/${course.slug}/${lesson.slug}`}
                            className="font-medium hover:text-amber-700 dark:hover:text-amber-400"
                          >
                            {lesson.title}
                          </Link>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {lesson.title}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {lesson.has_task && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                            <FileCode2 className="h-3 w-3" />
                            <span>Praktik</span>
                          </span>
                        )}
                        {lesson.is_free_preview && !isEnrolled && (
                          <Link
                            to={`/belajar/${course.slug}/${lesson.slug}`}
                            className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300"
                          >
                            Pratinjau Gratis
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>
    </article>
  );
}
