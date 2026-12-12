import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Ticket,
  BookOpen,
  Layers,
  Users,
  ArrowRight,
  FileCode2,
  MessageSquare,
  CheckCircle2,
  Clock,
  Send,
  ExternalLink,
  GraduationCap,
  ShieldCheck,
  Copy,
  Check,
  Paperclip,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";

export default function TeacherReferralHubPage() {
  const { user, isAuthenticated, isAdmin, isStaff, loading } = useAuth();

  // Tab aktif dari 3 box utama: "materi" | "tugas" | "diskusi"
  const [activeSection, setActiveSection] = useState("materi");

  const [packages, setPackages] = useState([]);
  const [loadingPkg, setLoadingPkg] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);

  // State Review Tugas Peserta
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [scoreDrafts, setScoreDrafts] = useState({});
  const [savingSubId, setSavingSubId] = useState(null);

  // State Diskusi Paket Referral
  const [selectedPkgId, setSelectedPkgId] = useState("");
  const [discussions, setDiscussions] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [sendingChat, setSendingChat] = useState(false);

  // 1. Muat Paket Kode Referral yang diampu oleh Teacher (atau semua jika Admin)
  const fetchTeacherPackages = useCallback(async () => {
    if (!user?.id || !isStaff) return;
    setLoadingPkg(true);

    let allowedIds = null;
    if (!isAdmin) {
      const { data: pivot } = await supabase
        .from("referral_code_teachers")
        .select("referral_code_id")
        .eq("teacher_id", user.id);

      allowedIds = (pivot || []).map((p) => p.referral_code_id);
      if (allowedIds.length === 0) {
        setPackages([]);
        setLoadingPkg(false);
        return;
      }
    }

    let query = supabase
      .from("referral_codes")
      .select(
        `
        id, code, title, description, is_active, max_uses, expires_at, created_at,
        referral_code_courses (
          course_id,
          courses (
            id, slug, title, level, thumbnail_url,
            chapters ( id, lessons ( id ) )
          )
        ),
        referral_redemptions (
          id, user_id, redeemed_at,
          profiles ( id, full_name, username )
        )
      `
      )
      .order("created_at", { ascending: false });

    if (allowedIds) {
      query = query.in("id", allowedIds);
    }

    const { data, error } = await query;
    if (!error && data) {
      const normalized = data.map((pkg) => ({
        ...pkg,
        courses: (pkg.referral_code_courses || [])
          .map((rcc) => rcc.courses)
          .filter(Boolean),
        members: pkg.referral_redemptions || [],
      }));
      setPackages(normalized);
      if (normalized.length > 0 && !selectedPkgId) {
        setSelectedPkgId(normalized[0].id);
      }
    }
    setLoadingPkg(false);
  }, [user?.id, isAdmin, isStaff, selectedPkgId]);

  useEffect(() => {
    if (isAuthenticated && isStaff) {
      fetchTeacherPackages();
    }
  }, [isAuthenticated, isStaff, fetchTeacherPackages]);

  // Kumpulkan semua ID kelas dan ID peserta dari paket referral teacher
  const managedCourseIds = useMemo(() => {
    const ids = new Set();
    packages.forEach((pkg) => pkg.courses.forEach((c) => ids.add(c.id)));
    return ids;
  }, [packages]);

  const managedStudentIds = useMemo(() => {
    const ids = new Set();
    packages.forEach((pkg) => pkg.members.forEach((m) => ids.add(m.user_id)));
    return ids;
  }, [packages]);

  // 2. Muat kiriman tugas peserta pada kelas-kelas dalam paket referral ini
  const fetchPackageSubmissions = useCallback(async () => {
    if (managedCourseIds.size === 0) {
      setSubmissions([]);
      return;
    }

    setLoadingSubs(true);
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        id, user_id, repo_or_demo_url, file_url, file_name, score, notes, status, feedback, submitted_at,
        profiles ( id, full_name, username ),
        lessons (
          id, title,
          chapters (
            courses ( id, title, slug )
          )
        )
      `
      )
      .order("submitted_at", { ascending: false });

    if (!error && data) {
      const filtered = data.filter((s) => {
        const courseId = s.lessons?.chapters?.courses?.id;
        const inCourse = managedCourseIds.has(courseId);
        return isAdmin ? inCourse : inCourse && managedStudentIds.has(s.user_id);
      });
      setSubmissions(filtered);

      const drafts = {};
      const scores = {};
      filtered.forEach((item) => {
        drafts[item.id] = item.feedback || "";
        scores[item.id] =
          item.score !== null && item.score !== undefined
            ? String(item.score)
            : "";
      });
      setFeedbackDrafts(drafts);
      setScoreDrafts(scores);
    }
    setLoadingSubs(false);
  }, [managedCourseIds, managedStudentIds, isAdmin]);

  useEffect(() => {
    if (packages.length > 0) {
      fetchPackageSubmissions();
    }
  }, [packages, fetchPackageSubmissions]);

  // 3. Muat diskusi paket referral terpilih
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
    if (activeSection === "diskusi" && selectedPkgId) {
      fetchDiscussions();
    }
  }, [activeSection, selectedPkgId, fetchDiscussions]);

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

  const handleCopyCode = (codeText) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCode(codeText);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleApproveSubmission = async (subId) => {
    const rawScore = (scoreDrafts[subId] ?? "").trim();
    let parsedScore = null;

    if (rawScore !== "") {
      const num = Number(rawScore);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        alert("Nilai tugas harus berupa angka antara 0 sampai 100.");
        return;
      }
      parsedScore = Math.round(num);
    }

    setSavingSubId(subId);
    const feedbackText = (feedbackDrafts[subId] || "").trim();

    const { error } = await supabase
      .from("submissions")
      .update({
        status: "reviewed",
        score: parsedScore,
        feedback: feedbackText || "Bagus! Tugas praktik telah lulus review.",
      })
      .eq("id", subId);

    setSavingSubId(null);
    if (error) {
      alert("Gagal menyimpan review tugas: " + error.message);
      return;
    }
    await fetchPackageSubmissions();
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

  const pendingSubsCount = submissions.filter(
    (s) => s.status === "pending"
  ).length;

  const featureBoxes = [
    {
      id: "materi",
      title: "Materi & Peserta Paket",
      badge: `${packages.length} Paket · ${managedStudentIds.size} Peserta`,
      description:
        "Lihat daftar paket kode referral yang kamu ampu, peserta yang tergabung, serta akses cepat ke silabus kelas.",
      icon: BookOpen,
      accentText: "text-amber-600 dark:text-amber-400",
      accentBg: "bg-amber-500/15 border-amber-500/30",
      activeRing:
        "border-amber-500/70 shadow-[0_0_28px_rgba(245,158,11,0.16)]",
    },
    {
      id: "tugas",
      title: "Review Tugas Peserta",
      badge:
        pendingSubsCount > 0
          ? `${pendingSubsCount} Menunggu Review`
          : `${submissions.length} Tugas Terkumpul`,
      description:
        "Periksa hasil proyek praktik peserta, berikan nilai serta catatan evaluasi, dan tandai kelulusan tugas.",
      icon: FileCode2,
      accentText: "text-emerald-600 dark:text-emerald-400",
      accentBg: "bg-emerald-500/15 border-emerald-500/30",
      activeRing:
        "border-emerald-500/70 shadow-[0_0_28px_rgba(16,185,129,0.16)]",
    },
    {
      id: "diskusi",
      title: "Diskusi & Bimbingan",
      badge: "Ruang Tanya-Jawab Paket",
      description:
        "Jawab pertanyaan teknis dan bimbing peserta yang tergabung di dalam paket kode referralmu.",
      icon: MessageSquare,
      accentText: "text-sky-600 dark:text-sky-400",
      accentBg: "bg-sky-500/15 border-sky-500/30",
      activeRing: "border-sky-500/70 shadow-[0_0_28px_rgba(14,165,233,0.16)]",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      {/* BANNER HEADER */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-9 dark:border-white/10 dark:bg-gradient-to-r dark:from-[#171412] dark:via-[#111216] dark:to-[#22121a]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Ruang Mentoring & Pengajar</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Pendampingan Program Referral
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Kelola materi kelas, pantau peserta per kode referral, periksa
              tugas praktik, dan bimbing peserta dari satu ruang kerja terpadu.
            </p>
          </div>

          <Link
            to="/admin"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-xs font-bold text-white shadow-[0_0_28px_rgba(245,158,11,0.4)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{isAdmin ? "Buka Studio Admin" : "Kelola Kurikulum & Kuis"}</span>
          </Link>
        </div>
      </section>

      {/* 3 BOX NAVIGASI UTAMA */}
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
        {/* === 1. SECTION MATERI & PESERTA PAKET === */}
        {activeSection === "materi" && (
          <>
            {loadingPkg ? (
              <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)] dark:border-white/10 dark:bg-[#111216]">
                Memuat paket referral pengajar...
              </div>
            ) : packages.length === 0 ? (
              <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center dark:border-white/10 dark:bg-[#111216]">
                <Ticket className="mx-auto h-8 w-8 text-amber-500 opacity-75" />
                <p className="mt-2.5 text-sm font-bold">
                  Belum ada paket kode referral yang ditugaskan
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Admin dapat menambahkan akunmu sebagai pengajar pada menu
                  Settings di tab Kode Referral.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {packages.map((pkg) => (
                  <section
                    key={pkg.id}
                    className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 dark:border-white/10 dark:bg-[#111216]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 dark:border-white/10">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(pkg.code)}
                            title="Salin kode referral"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-300"
                          >
                            <Ticket className="h-3.5 w-3.5" />
                            <span>{pkg.code}</span>
                            {copiedCode === pkg.code ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3 opacity-70" />
                            )}
                          </button>

                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              pkg.is_active
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "bg-stone-500/15 text-stone-400"
                            }`}
                          >
                            {pkg.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-lg font-bold">{pkg.title}</h3>
                        {pkg.description && (
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {pkg.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 font-semibold dark:border-white/10">
                          <Users className="h-3.5 w-3.5 text-amber-500" />
                          <span>{pkg.members.length} Peserta</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 font-semibold dark:border-white/10">
                          <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                          <span>{pkg.courses.length} Kelas</span>
                        </span>
                      </div>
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

                            <div className="flex gap-2 border-t border-[var(--border-hairline)] p-3.5 dark:border-white/10">
                              <Link
                                to={`/kelas/${course.slug}`}
                                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
                              >
                                <span>Tinjau Kelas</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    <div className="mt-6 border-t border-[var(--border-hairline)] pt-4 dark:border-white/10">
                      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Peserta dalam Paket {pkg.code} ({pkg.members.length})
                      </p>
                      {pkg.members.length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)]">
                          Belum ada peserta yang mengklaim kode ini.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {pkg.members.map((m) => (
                            <span
                              key={m.id}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold dark:border-white/10"
                            >
                              <span>{m.profiles?.full_name || "Peserta"}</span>
                              {m.profiles?.username && (
                                <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                                  @{m.profiles.username}
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}

        {/* === 2. SECTION REVIEW TUGAS PESERTA === */}
        {activeSection === "tugas" && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 dark:border-white/10 dark:bg-[#111216]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold">
                  Review Tugas Praktik Peserta
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Periksa file atau tautan karya peserta, masukkan nilai (0–100)
                  dan catatan evaluasi, lalu klik Simpan Nilai & Luluskan.
                </p>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {pendingSubsCount} Menunggu Review
              </span>
            </div>

            {loadingSubs ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Memuat daftar tugas peserta...
              </p>
            ) : submissions.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-10 text-center dark:border-white/10">
                <FileCode2 className="mx-auto h-7 w-7 text-emerald-500 opacity-75" />
                <p className="mt-2 text-sm font-semibold">
                  Belum ada kiriman tugas dari peserta
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Tugas praktik yang dikirim peserta pada kelas paket ini akan
                  muncul di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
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

                          {sub.score !== null && sub.score !== undefined && (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300">
                              Nilai: {sub.score}/100
                            </span>
                          )}

                          <span className="text-xs font-bold">
                            {sub.profiles?.full_name || "Peserta"}
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">
                            · {sub.lessons?.chapters?.courses?.title}
                          </span>
                        </div>
                        <h4 className="mt-1.5 text-sm font-bold">
                          {sub.lessons?.title}
                        </h4>
                        {sub.notes && (
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">
                            Catatan peserta: "{sub.notes}"
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {sub.repo_or_demo_url && (
                          <a
                            href={sub.repo_or_demo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold transition hover:border-emerald-500 dark:border-white/10"
                          >
                            <span>Buka Link Karya</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}

                        {sub.file_url && (
                          <a
                            href={sub.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-300"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span className="max-w-[180px] truncate">
                              {sub.file_name || "Lihat File Tugas"}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Input Nilai (0-100), Feedback & Tombol Luluskan */}
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-2 sm:w-36">
                        <label className="shrink-0 text-[11px] font-bold text-[var(--text-secondary)]">
                          Nilai:
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={scoreDrafts[sub.id] ?? ""}
                          onChange={(e) =>
                            setScoreDrafts((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          placeholder="0-100"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center text-xs font-bold focus:border-emerald-500 focus:outline-none dark:border-white/10"
                        />
                      </div>

                      <input
                        type="text"
                        value={feedbackDrafts[sub.id] ?? ""}
                        onChange={(e) =>
                          setFeedbackDrafts((prev) => ({
                            ...prev,
                            [sub.id]: e.target.value,
                          }))
                        }
                        placeholder="Tulis feedback atau catatan perbaikan untuk peserta..."
                        className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/10"
                      />

                      <button
                        type="button"
                        disabled={savingSubId === sub.id}
                        onClick={() => handleApproveSubmission(sub.id)}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {savingSubId === sub.id
                            ? "Menyimpan..."
                            : sub.status === "reviewed"
                              ? "Perbarui Nilai & Review"
                              : "Simpan Nilai & Luluskan"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* === 3. SECTION DISKUSI & BIMBINGAN === */}
        {activeSection === "diskusi" && (
          <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7 dark:border-white/10 dark:bg-[#111216]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold">
                  Forum Diskusi & Bimbingan Paket
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Balas pertanyaan peserta pada paket kode referral yang kamu
                  ampu.
                </p>
              </div>

              {packages.length > 0 && (
                <select
                  value={selectedPkgId}
                  onChange={(e) => setSelectedPkgId(e.target.value)}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold focus:border-sky-500 focus:outline-none dark:border-white/10"
                >
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.code} — {pkg.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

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
                    Kirim pesan sambutan atau arahan belajar untuk peserta di
                    bawah!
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
                            ? "border-amber-500/35 bg-amber-500/15"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-white/10"
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <span className="font-bold">
                            {msg.profiles?.full_name || "Pengguna"}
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

            <form
              onSubmit={handleSendDiscussion}
              className="mt-4 flex items-center gap-2"
            >
              <input
                type="text"
                disabled={!selectedPkgId}
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Tulis balasan atau arahan untuk peserta..."
                className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs focus:border-sky-500 focus:outline-none dark:border-white/10"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatMessage.trim() || !selectedPkgId}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(14,165,233,0.35)] transition hover:bg-sky-500 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sendingChat ? "..." : "Kirim"}</span>
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}