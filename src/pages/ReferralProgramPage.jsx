import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Ticket,
  BookOpen,
  Layers,
  GraduationCap,
  ArrowRight,
  Plus,
  X,
  FileCode2,
  MessageSquare,
  CheckCircle2,
  Clock,
  Send,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";

export default function ReferralProgramPage() {
  const {
    user,
    isAuthenticated,
    loading,
    hasReferral,
    myReferrals,
    refreshProfile,
  } = useAuth();

  // Tab aktif dari 3 box utama: "materi" | "tugas" | "diskusi"
  const [activeSection, setActiveSection] = useState("materi");

  // Modal Klaim Kode Baru
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Data Review Tugas khusus kelas referral
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  // Data Diskusi khusus paket referral
  const [selectedPkgId, setSelectedPkgId] = useState("");
  const [discussions, setDiscussions] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [sendingChat, setSendingChat] = useState(false);

  // Kumpulkan semua ID & judul kelas yang berasal dari paket referral peserta
  const referralPackages = useMemo(
    () =>
      (myReferrals || [])
        .map((item) => ({
          redemptionId: item.id,
          redeemedAt: item.redeemed_at,
          ...item.referral_codes,
          courses: (item.referral_codes?.referral_code_courses || [])
            .map((rcc) => rcc.courses)
            .filter(Boolean),
        }))
        .filter((pkg) => pkg.id),
    [myReferrals]
  );

  const referralCourseIds = useMemo(() => {
    const ids = new Set();
    referralPackages.forEach((pkg) =>
      pkg.courses.forEach((c) => ids.add(c.id))
    );
    return ids;
  }, [referralPackages]);

  const totalReferralCourses = referralCourseIds.size;

  // Set default paket aktif untuk forum diskusi
  useEffect(() => {
    if (referralPackages.length > 0 && !selectedPkgId) {
      setSelectedPkgId(referralPackages[0].id);
    }
  }, [referralPackages, selectedPkgId]);

  // Ambil daftar Review Tugas milik user untuk kelas-kelas referral
  const fetchReferralSubmissions = useCallback(async () => {
    if (!user?.id) return;
    setLoadingSubs(true);
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        id, repo_or_demo_url, notes, status, feedback, submitted_at,
        lessons (
          id, title,
          chapters (
            courses ( id, title, slug )
          )
        )
      `
      )
      .eq("user_id", user.id)
      .order("submitted_at", { ascending: false });

    if (!error && data) {
      const filtered = data.filter((s) =>
        referralCourseIds.has(s.lessons?.chapters?.courses?.id)
      );
      setSubmissions(filtered);
    }
    setLoadingSubs(false);
  }, [user?.id, referralCourseIds]);

  // Ambil pesan diskusi untuk paket referral terpilih
  const fetchDiscussions = useCallback(async () => {
    if (!selectedPkgId) return;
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
      .order("created_at", { ascending: true });

    if (!error && data) {
      setDiscussions(data);
    }
    setLoadingChat(false);
  }, [selectedPkgId]);

  useEffect(() => {
    if (isAuthenticated && hasReferral) {
      fetchReferralSubmissions();
    }
  }, [isAuthenticated, hasReferral, fetchReferralSubmissions]);

  useEffect(() => {
    if (activeSection === "diskusi" && selectedPkgId) {
      fetchDiscussions();
    }
  }, [activeSection, selectedPkgId, fetchDiscussions]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 text-center text-xs text-[var(--text-secondary)]">
        Memuat program referral...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!hasReferral) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleClaimMore = async (e) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setSubmitting(true);
    setErrorMsg("");

    const { error } = await supabase.rpc("redeem_referral_code", {
      input_code: codeInput.trim(),
    });

    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setCodeInput("");
    setIsModalOpen(false);
    await refreshProfile();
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
      alert("Gagal mengirim pesan diskusi: " + error.message);
      return;
    }

    setChatMessage("");
    await fetchDiscussions();
  };

  const reviewedCount = submissions.filter(
    (s) => s.status === "reviewed"
  ).length;

  const featureBoxes = [
    {
      id: "materi",
      title: "Materi",
      badge: `${totalReferralCourses} Kelas Eksklusif`,
      description:
        "Akses modul bacaan, video panduan, dan silabus kelas khusus dalam paket referral.",
      icon: BookOpen,
      accentText: "text-amber-600 dark:text-amber-400",
      accentBg: "bg-amber-500/15 border-amber-500/30",
      activeRing:
        "border-amber-500/70 shadow-[0_0_28px_rgba(245,158,11,0.16)]",
    },
    {
      id: "tugas",
      title: "Review Tugas",
      badge: `${reviewedCount}/${submissions.length} Lulus Review`,
      description:
        "Pantau status pengumpulan proyek praktik dan baca umpan balik langsung dari pengajar.",
      icon: FileCode2,
      accentText: "text-emerald-600 dark:text-emerald-400",
      accentBg: "bg-emerald-500/15 border-emerald-500/30",
      activeRing:
        "border-emerald-500/70 shadow-[0_0_28px_rgba(16,185,129,0.16)]",
    },
    {
      id: "diskusi",
      title: "Diskusi",
      badge: "Forum Komunitas & Mentor",
      description:
        "Ruang tanya-jawab kendala teknis dan diskusi materi bersama pengajar serta sesama peserta.",
      icon: MessageSquare,
      accentText: "text-sky-600 dark:text-sky-400",
      accentBg: "bg-sky-500/15 border-sky-500/30",
      activeRing: "border-sky-500/70 shadow-[0_0_28px_rgba(14,165,233,0.16)]",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      {/* BANNER HEADER GAYA EXECUTIVE GLOW */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-9 dark:border-white/10 dark:bg-gradient-to-r dark:from-[#171412] dark:via-[#111216] dark:to-[#22121a]">
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
              <Ticket className="h-3.5 w-3.5" />
              <span>Akses Paket & Kelas Khusus</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Program & Kelas Referral
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Kumpulan kelas eksklusif yang terbuka melalui kode referral
              akunmu. Dilengkapi bimbingan pengajar khusus dan pemantauan
              progres belajar.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setErrorMsg("");
              setIsModalOpen(true);
            }}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-xs font-bold text-white shadow-[0_0_28px_rgba(245,158,11,0.4)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
          >
            <Plus className="h-4 w-4" />
            <span>Klaim Kode Baru</span>
          </button>
        </div>
      </section>

      {/* 3 BOX UTAMA: MATERI, REVIEW TUGAS, DISKUSI */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {featureBoxes.map((box) => {
          const Icon = box.icon;
          const isActive = activeSection === box.id;

          return (
            <button
              key={box.id}
              type="button"
              onClick={() => setActiveSection(box.id)}
              className={`group flex cursor-pointer flex-col justify-between rounded-3xl border bg-[var(--bg-surface)] p-6 text-left transition-all hover:-translate-y-0.5 dark:bg-[#111216] ${
                isActive
                  ? box.activeRing
                  : "border-[var(--border-hairline)] hover:border-white/25 dark:border-white/10"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${box.accentBg}`}
                  >
                    <Icon className={`h-5 w-5 ${box.accentText}`} />
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${box.accentBg} ${box.accentText}`}
                  >
                    {box.badge}
                  </span>
                </div>

                <h2 className="mt-4 text-base font-extrabold tracking-tight">
                  {box.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {box.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5 text-xs font-semibold dark:border-white/10">
                <span
                  className={
                    isActive ? box.accentText : "text-[var(--text-secondary)]"
                  }
                >
                  {isActive ? "Sedang Ditampilkan" : `Buka ${box.title}`}
                </span>
                <ArrowRight
                  className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 ${
                    isActive ? box.accentText : "text-[var(--text-secondary)]"
                  }`}
                />
              </div>
            </button>
          );
        })}
      </section>

      {/* KONTEN DINAMIS SESUAI BOX YANG DIPILIH */}
      <div className="mt-8">
        {/* === 1. SECTION MATERI (PAKET & KELAS REFERRAL) === */}
        {activeSection === "materi" && (
          <div className="space-y-8">
            {referralPackages.map((pkg) => (
              <section
                key={pkg.redemptionId}
                className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 dark:border-white/10 dark:bg-[#111216]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 dark:border-white/10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold text-amber-800 dark:text-amber-300">
                        <Ticket className="h-3.5 w-3.5" />
                        <span>{pkg.code}</span>
                      </span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        Bergabung{" "}
                        {new Date(pkg.redeemedAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-bold">{pkg.title}</h3>
                    {pkg.description && (
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {pkg.description}
                      </p>
                    )}
                  </div>

                  <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-semibold dark:border-white/10">
                    {pkg.courses.length} Kelas Khusus
                  </span>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {pkg.courses.map((course) => {
                    const totalChapters = course.chapters?.length || 0;
                    const totalLessons = (course.chapters || []).reduce(
                      (acc, ch) => acc + (ch.lessons?.length || 0),
                      0
                    );

                    return (
                      <article
                        key={course.id}
                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] transition hover:border-amber-500/60 dark:border-white/10"
                      >
                        <div>
                          <div className="relative h-32 bg-[var(--bg-subtle)]">
                            {course.thumbnail_url ? (
                              <img
                                src={course.thumbnail_url}
                                alt={course.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <BookOpen className="h-7 w-7 opacity-25" />
                              </div>
                            )}
                            <span className="absolute left-3 top-3 rounded-full bg-stone-950/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              {course.level}
                            </span>
                          </div>

                          <div className="p-4">
                            <h4 className="line-clamp-2 text-sm font-bold">
                              {course.title}
                            </h4>

                            {course.teacher?.full_name && (
                              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                                <GraduationCap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                <span>{course.teacher.full_name}</span>
                              </p>
                            )}

                            <p className="mt-2 flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                              <span className="inline-flex items-center gap-1">
                                <Layers className="h-3 w-3" />
                                {totalChapters} Bab
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-3 w-3" />
                                {totalLessons} Modul
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-[var(--border-hairline)] p-3.5 dark:border-white/10">
                          <Link
                            to={`/kelas/${course.slug}`}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                          >
                            <span>Masuk ke Kelas</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* === 2. SECTION REVIEW TUGAS === */}
        {activeSection === "tugas" && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 dark:border-white/10 dark:bg-[#111216]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold">
                  Status & Review Tugas Kelas Referral
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Daftar proyek praktik yang kamu kumpulkan dari modul di
                  paket referral ini.
                </p>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {reviewedCount} dari {submissions.length} Lulus
              </span>
            </div>

            {loadingSubs ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Memuat riwayat tugas...
              </p>
            ) : submissions.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-10 text-center dark:border-white/10">
                <FileCode2 className="mx-auto h-7 w-7 text-emerald-500 opacity-75" />
                <p className="mt-2 text-sm font-semibold">
                  Belum ada tugas proyek yang dikumpulkan
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Buka modul praktik pada kelas referral dan kirimkan link
                  karyamu untuk direview pengajar.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5 dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              sub.status === "reviewed"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                            }`}
                          >
                            {sub.status === "reviewed" ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            <span>
                              {sub.status === "reviewed"
                                ? "Lulus Review"
                                : "Menunggu Review"}
                            </span>
                          </span>
                          <span className="text-xs font-medium text-[var(--text-secondary)]">
                            {sub.lessons?.chapters?.courses?.title}
                          </span>
                        </div>
                        <h4 className="mt-1.5 text-sm font-bold">
                          {sub.lessons?.title}
                        </h4>
                      </div>

                      <a
                        href={sub.repo_or_demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3.5 py-1.5 text-xs font-semibold transition hover:border-emerald-500 dark:border-white/10"
                      >
                        <span>Lihat Karya</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    {sub.feedback && (
                      <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                        <strong>Catatan Pengajar:</strong> {sub.feedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* === 3. SECTION DISKUSI === */}
        {activeSection === "diskusi" && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 dark:border-white/10 dark:bg-[#111216]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold">
                  Ruang Diskusi Paket Referral
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Diskusikan materi atau kendala latihan bersama pengajar dan
                  peserta satu kode.
                </p>
              </div>

              {referralPackages.length > 1 && (
                <select
                  value={selectedPkgId}
                  onChange={(e) => setSelectedPkgId(e.target.value)}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold focus:border-sky-500 focus:outline-none dark:border-white/10"
                >
                  {referralPackages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.code} — {pkg.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Daftar Pesan Diskusi */}
            <div className="max-h-96 space-y-3 overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 dark:border-white/10">
              {loadingChat ? (
                <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  Memuat percakapan...
                </p>
              ) : discussions.length === 0 ? (
                <div className="py-10 text-center">
                  <MessageSquare className="mx-auto h-7 w-7 text-sky-500 opacity-75" />
                  <p className="mt-2 text-xs font-semibold">
                    Belum ada diskusi di paket ini
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Mulai kirim pertanyaan atau sapaan pertamamu di bawah!
                  </p>
                </div>
              ) : (
                discussions.map((msg) => {
                  const isMine = msg.user_id === user?.id;
                  const isMentor =
                    msg.profiles?.role === "teacher" ||
                    msg.profiles?.role === "admin";

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-xl rounded-2xl border px-4 py-3 text-xs ${
                          isMine
                            ? "border-sky-500/30 bg-sky-500/15"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-white/10"
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <span className="font-bold">
                            {msg.profiles?.full_name || "Peserta"}
                          </span>
                          {isMentor && (
                            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                              Pengajar
                            </span>
                          )}
                          <span className="text-[10px] text-[var(--text-secondary)]">
                            {new Date(msg.created_at).toLocaleTimeString(
                              "id-ID",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>
                        </div>
                        <p className="whitespace-pre-line leading-relaxed">
                          {msg.message}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Form Kirim Pesan */}
            <form
              onSubmit={handleSendDiscussion}
              className="mt-4 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Tulis pertanyaan atau tanggapan diskusi..."
                className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs focus:border-sky-500 focus:outline-none dark:border-white/10"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatMessage.trim()}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(14,165,233,0.35)] transition hover:bg-sky-500 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sendingChat ? "..." : "Kirim"}</span>
              </button>
            </form>
          </section>
        )}
      </div>

      {/* MODAL KLAIM KODE REFERRAL BARU */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => !submitting && setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl dark:border-white/10 dark:bg-[#111216]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 dark:border-white/10">
              <h3 className="text-base font-bold">Klaim Kode Referral Baru</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleClaimMore} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1.5 block font-semibold">
                  Masukkan Kode Referral
                </label>
                <input
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: BOOTCAMP-BATCH2"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm uppercase focus:border-amber-500 focus:outline-none dark:border-white/10"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-rose-500">{errorMsg}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || !codeInput.trim()}
                  className="cursor-pointer rounded-xl bg-amber-600 px-5 py-2 font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.35)] disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                >
                  {submitting ? "Memproses..." : "Klaim Sekarang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}