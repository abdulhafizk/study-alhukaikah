import { useState } from "react";
import { ArrowRight, Check, Copy, Send, Sparkles } from "lucide-react";

export default function CourseForumTab({
  course,
  pendingSubsCount,
  totalSubsCount,
  studentCount,
  selectedPkgId,
  onSelectPkgId,
  discussions,
  loadingChat,
  chatMessage,
  onChatMessageChange,
  sendingChat,
  onSendDiscussion,
  onGoToTasks,
}) {
  const [copiedCode, setCopiedCode] = useState(null);

  const handleCopyCode = (codeText, e) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(codeText);
    setCopiedCode(codeText);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Banner Cover Kelas */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-gradient-to-r from-stone-900 via-[#181512] to-amber-950/60 p-6 sm:p-8 dark:border-[var(--border-hairline)]">
        {course.thumbnail_url && (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
        )}
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3 w-3" />
            <span>{course.level}</span>
          </span>
          <h2 className="mt-2.5 text-xl font-extrabold text-white sm:text-2xl">
            {course.title}
          </h2>
          {course.description && (
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-stone-300">
              {course.description}
            </p>
          )}
        </div>
      </div>

      {/* Layout 2 Kolom Ala Stream Google Classroom */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar Kiri: Ringkasan & Kode Akses */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              Ringkasan Kelas
            </h3>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">
                  Tugas Perlu Review
                </span>
                <span className="font-extrabold text-amber-500">
                  {pendingSubsCount} Tugas
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">
                  Total Tugas Masuk
                </span>
                <span className="font-bold">{totalSubsCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">
                  Peserta Terdaftar
                </span>
                <span className="font-bold">{studentCount} Orang</span>
              </div>
            </div>

            {pendingSubsCount > 0 && (
              <button
                type="button"
                onClick={onGoToTasks}
                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
              >
                <span>Periksa Tugas Sekarang</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {course.linkedPackages?.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                Kode Paket Referral
              </h3>
              <div className="mt-3 space-y-2">
                {course.linkedPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs dark:border-[var(--border-hairline)]"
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
          {course.linkedPackages?.length > 0 ? (
            <>
              <form
                onSubmit={onSendDiscussion}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
              >
                {course.linkedPackages.length > 1 && (
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Tujuan Paket Forum:
                    </span>
                    <select
                      value={selectedPkgId}
                      onChange={(e) => onSelectPkgId(e.target.value)}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold focus:outline-none dark:border-[var(--border-hairline)]"
                    >
                      {course.linkedPackages.map((pkg) => (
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
                  onChange={(e) => onChatMessageChange(e.target.value)}
                  placeholder="Umumkan sesuatu atau beri arahan belajar untuk peserta kelas ini..."
                  className="w-full resize-none rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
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
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)] dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
                  Memuat linimasa forum...
                </div>
              ) : discussions.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)] dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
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
                        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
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
                            {new Date(msg.created_at).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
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
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)] dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
              Forum diskusi aktif otomatis jika kelas ini ditautkan ke paket
              kode referral.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}