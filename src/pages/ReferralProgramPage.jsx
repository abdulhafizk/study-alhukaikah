import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Ticket,
  BookOpen,
  Layers,
  GraduationCap,
  ArrowRight,
  Plus,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";

export default function ReferralProgramPage() {
  const {
    isAuthenticated,
    loading,
    hasReferral,
    myReferrals,
    refreshProfile,
  } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      {/* BANNER HEADER GAYA EXECUTIVE GLOW (SEPERTI GAMBAR 1) */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-9 dark:border-white/10 dark:bg-gradient-to-r dark:from-[#171412] dark:via-[#121216] dark:to-[#22121a]">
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

      {/* DAFTAR PAKET REFERRAL */}
      <div className="mt-8 space-y-8">
        {myReferrals.map((item) => {
          const pkg = item.referral_codes;
          if (!pkg) return null;

          const courses = (pkg.referral_code_courses || [])
            .map((rcc) => rcc.courses)
            .filter(Boolean);

          return (
            <section
              key={item.id}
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
                      {new Date(item.redeemed_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-lg font-bold">{pkg.title}</h2>
                  {pkg.description && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {pkg.description}
                    </p>
                  )}
                </div>

                <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-semibold dark:border-white/10">
                  {courses.length} Kelas Khusus
                </span>
              </div>

              {/* Grid Kelas Khusus dalam Paket */}
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => {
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
                          <h3 className="line-clamp-2 text-sm font-bold">
                            {course.title}
                          </h3>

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
          );
        })}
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