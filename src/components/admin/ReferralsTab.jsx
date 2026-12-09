import { useState } from "react";
import {
  Ticket,
  Plus,
  Users,
  BookOpen,
  Copy,
  Check,
  Trash2,
  Power,
  ChevronDown,
  ChevronUp,
  UserCheck,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ConfirmDialog from "./ConfirmDialog";

export default function ReferralsTab({
  courses,
  referrals,
  onRefreshReferrals,
  flash,
}) {
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [creating, setCreating] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toggleCourseSelection = (courseId) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    const cleanCode = code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");

    if (!cleanCode || !title.trim()) {
      alert("Kode referral dan nama paket wajib diisi.");
      return;
    }

    if (selectedCourseIds.length === 0) {
      alert("Pilih minimal 1 kelas khusus untuk paket kode referral ini.");
      return;
    }

    setCreating(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: createdRef, error } = await supabase
      .from("referral_codes")
      .insert({
        code: cleanCode,
        title: title.trim(),
        description: description.trim() || null,
        max_uses: maxUses ? Number(maxUses) : null,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        created_by: user?.id || null,
      })
      .select()
      .single();

    if (error) {
      setCreating(false);
      alert(
        error.code === "23505"
          ? `Kode "${cleanCode}" sudah ada. Gunakan kode lain.`
          : "Gagal membuat kode referral: " + error.message
      );
      return;
    }

    // Simpan relasi kelas-kelas yang tergabung di dalam paket kode referral
    const courseRows = selectedCourseIds.map((courseId) => ({
      referral_code_id: createdRef.id,
      course_id: courseId,
    }));

    const { error: relError } = await supabase
      .from("referral_code_courses")
      .insert(courseRows);

    setCreating(false);

    if (relError) {
      alert("Kode dibuat, tetapi gagal menautkan kelas: " + relError.message);
      return;
    }

    setCode("");
    setTitle("");
    setDescription("");
    setMaxUses("");
    setExpiresAt("");
    setSelectedCourseIds([]);
    await onRefreshReferrals();
    flash(`Paket kode referral "${cleanCode}" berhasil dibuat.`);
  };

  const handleToggleActive = async (refItem) => {
    const { error } = await supabase
      .from("referral_codes")
      .update({ is_active: !refItem.is_active })
      .eq("id", refItem.id);

    if (!error) {
      await onRefreshReferrals();
      flash(
        `Kode ${refItem.code} ${!refItem.is_active ? "diaktifkan" : "dinonaktifkan"}.`
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase
      .from("referral_codes")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);

    if (!error) {
      setDeleteTarget(null);
      await onRefreshReferrals();
      flash(`Paket kode referral "${deleteTarget.code}" berhasil dihapus.`);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* FORM BUAT PAKET KODE REFERRAL */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
            Program Bundling & Komunitas
          </p>
          <h2 className="mt-1 text-base font-bold">
            Buat Paket Kode Referral Baru
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Satu kode referral dapat membuka akses ke beberapa kelas khusus
            sekaligus.
          </p>
        </div>

        <form onSubmit={handleCreateReferral} className="space-y-4 text-xs">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block font-semibold">Kode Referral</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Mis. BOOTCAMP-2026"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono font-bold uppercase tracking-wider focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">
                Nama Paket / Program
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. Kelas Khusus Mitra Kampus"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">
                Kuota Peserta (Opsional)
              </label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Kosong = Tanpa batas"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">
                Berlaku Hingga (Opsional)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              Deskripsi Singkat Paket (Opsional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan manfaat atau keterangan batch peserta..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
            />
          </div>

          {/* PILIH BANYAK KELAS KHUSUS */}
          <div>
            <label className="mb-2 block font-semibold">
              Pilih Kelas yang Termasuk dalam Kode Referral (
              {selectedCourseIds.length} dipilih)
            </label>
            {courses.length === 0 ? (
              <p className="text-[11px] text-[var(--text-secondary)]">
                Belum ada kelas tersedia. Buat kelas terlebih dahulu di tab
                Kurikulum.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((c) => {
                  const checked = selectedCourseIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 transition ${
                        checked
                          ? "border-amber-500 bg-amber-500/10"
                          : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-amber-500/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCourseSelection(c.id)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-semibold">{c.title}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">
                          {c.level} · {c.is_paid ? "Berbayar" : "Gratis"}
                          {c.is_private ? " · Privat" : ""}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 font-semibold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
            >
              <Plus className="h-4 w-4" />
              <span>
                {creating ? "Menyimpan..." : "Simpan Paket Kode Referral"}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* DAFTAR PAKET KODE REFERRAL & PESERTA DI DALAMNYA */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)]">
          Daftar Kode Referral Aktif & Riwayat Peserta ({referrals.length})
        </h3>

        {referrals.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
            Belum ada paket kode referral yang dibuat.
          </div>
        ) : (
          referrals.map((ref) => {
            const members = ref.referral_redemptions || [];
            const bundledCourses = (ref.referral_code_courses || [])
              .map((rcc) => rcc.courses)
              .filter(Boolean);
            const isExpanded = expandedId === ref.id;

            return (
              <div
                key={ref.id}
                className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              >
                <div className="flex flex-col justify-between gap-4 p-6 lg:flex-row lg:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold tracking-wider text-amber-800 dark:text-amber-300">
                        <Ticket className="h-3.5 w-3.5" />
                        <span>{ref.code}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleCopy(ref.code)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-semibold hover:border-amber-500"
                      >
                        {copiedCode === ref.code ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            <span className="text-emerald-500">Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          ref.is_active
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-stone-500/15 text-[var(--text-secondary)]"
                        }`}
                      >
                        {ref.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold">{ref.title}</h4>
                    {ref.description && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        {ref.description}
                      </p>
                    )}

                    {/* Badge Kelas dalam Paket */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                        <BookOpen className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Kelas Paket ({bundledCourses.length}):</span>
                      </span>
                      {bundledCourses.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-medium"
                        >
                          {c.title}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Aksi & Tombol Lihat Anggota Paket */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : ref.id)
                      }
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold transition hover:border-amber-500"
                    >
                      <Users className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      <span>
                        Anggota Paket ({members.length}
                        {ref.max_uses ? ` / ${ref.max_uses}` : ""})
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(ref)}
                      title={
                        ref.is_active ? "Nonaktifkan Kode" : "Aktifkan Kode"
                      }
                      className="cursor-pointer rounded-xl border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:border-amber-500 hover:text-[var(--text-primary)]"
                    >
                      <Power className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ref)}
                      title="Hapus Paket Referral"
                      className="cursor-pointer rounded-xl border border-red-500/30 p-2 text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* PANEL DAFTAR PESERTA DALAM PAKET REFERRAL */}
                {isExpanded && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-6 py-4">
                    <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Peserta yang Tergabung dalam Kode {ref.code} (
                      {members.length})
                    </p>

                    {members.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        Belum ada peserta yang mengklaim kode referral ini.
                      </p>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <UserCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                              <div>
                                <p className="font-bold">
                                  {m.profiles?.full_name || "Peserta"}
                                </p>
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  {m.profiles?.username
                                    ? `@${m.profiles.username} · `
                                    : ""}
                                  {new Date(m.redeemed_at).toLocaleDateString(
                                    "id-ID",
                                    {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    }
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Hapus Paket Kode Referral?"
        message={
          deleteTarget
            ? `Paket kode "${deleteTarget.code}" akan dihapus. Peserta yang sudah masuk kelas tetap dapat belajar, tetapi kode ini tidak bisa diklaim lagi.`
            : ""
        }
        confirmLabel="Ya, Hapus Kode"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}