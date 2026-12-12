import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Ticket,
  Plus,
  Trash2,
  Power,
  Copy,
  Check,
  Users,
  BookOpen,
  Calendar,
  Sparkles,
  X,
  ChevronDown,
  ChevronUp,
  Search,
  Settings,
  GraduationCap,
  UserMinus,
} from "lucide-react";
import ConfirmDialog from "../ui/ConfirmDialog";
import { supabase } from "../../lib/supabase";

function generateRandomReferralCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BATCH-${suffix}`;
}

function toDateInputValue(isoString) {
  if (!isoString) return "";
  try {
    return new Date(isoString).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

export default function ReferralsTab({
  referrals = [],
  courses = [],
  teachers = [],
  onRefresh,
  flash,
}) {
  // Modal Buat Baru / Edit Settings Kode Referral
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReferral, setEditingReferral] = useState(null);
  const [removingMemberId, setRemovingMemberId] = useState(null);

  // State ConfirmDialog Kustom
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [saving, setSaving] = useState(false);

  // Pencarian & UI State Kartu
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const openCreateModal = () => {
    setEditingReferral(null);
    setCode("");
    setTitle("");
    setDescription("");
    setMaxUses("");
    setExpiresAt("");
    setIsActive(true);
    setSelectedCourseIds([]);
    setSelectedTeacherIds([]);
    setIsModalOpen(true);
  };

  const openSettingsModal = (item) => {
    setEditingReferral(item);
    setCode(item.code || "");
    setTitle(item.title || "");
    setDescription(item.description || "");
    setMaxUses(item.max_uses ? String(item.max_uses) : "");
    setExpiresAt(toDateInputValue(item.expires_at));
    setIsActive(Boolean(item.is_active));
    setSelectedCourseIds(
      (item.referral_code_courses || [])
        .map((rcc) => rcc.course_id || rcc.courses?.id)
        .filter(Boolean)
    );
    setSelectedTeacherIds(
      (item.referral_code_teachers || [])
        .map((rct) => rct.teacher_id || rct.profiles?.id)
        .filter(Boolean)
    );
    setIsModalOpen(true);
  };

  const toggleCourseSelection = (courseId) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const toggleTeacherSelection = (teacherId) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(teacherId)
        ? prev.filter((id) => id !== teacherId)
        : [...prev, teacherId]
    );
  };

  const handleSaveReferral = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, "-");
    if (!cleanCode || !title.trim()) return;

    if (selectedCourseIds.length === 0) {
      flash?.("Pilih minimal 1 kelas untuk paket referral ini.", "error");
      return;
    }

    setSaving(true);
    let targetReferralId = editingReferral?.id;

    const payload = {
      code: cleanCode,
      title: title.trim(),
      description: description.trim() || null,
      max_uses: maxUses ? Number(maxUses) : null,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      is_active: isActive,
    };

    if (editingReferral) {
      const { error } = await supabase
        .from("referral_codes")
        .update(payload)
        .eq("id", editingReferral.id);

      if (error) {
        setSaving(false);
        flash?.("Gagal menyimpan pengaturan kode: " + error.message, "error");
        return;
      }

      await Promise.all([
        supabase
          .from("referral_code_courses")
          .delete()
          .eq("referral_code_id", editingReferral.id),
        supabase
          .from("referral_code_teachers")
          .delete()
          .eq("referral_code_id", editingReferral.id),
      ]);
    } else {
      const { data: created, error } = await supabase
        .from("referral_codes")
        .insert(payload)
        .select()
        .single();

      if (error) {
        setSaving(false);
        flash?.("Gagal membuat kode referral: " + error.message, "error");
        return;
      }
      targetReferralId = created.id;
    }

    const courseRows = selectedCourseIds.map((courseId) => ({
      referral_code_id: targetReferralId,
      course_id: courseId,
    }));

    const { error: courseErr } = await supabase
      .from("referral_code_courses")
      .insert(courseRows);

    if (courseErr) {
      setSaving(false);
      flash?.("Gagal menautkan daftar kelas: " + courseErr.message, "error");
      return;
    }

    if (selectedTeacherIds.length > 0) {
      const teacherRows = selectedTeacherIds.map((teacherId) => ({
        referral_code_id: targetReferralId,
        teacher_id: teacherId,
      }));

      const { error: teacherErr } = await supabase
        .from("referral_code_teachers")
        .insert(teacherRows);

      if (teacherErr) {
        setSaving(false);
        flash?.(
          "Paket tersimpan, namun gagal menautkan pengajar: " +
            teacherErr.message,
          "error"
        );
        return;
      }
    }

    setSaving(false);
    setIsModalOpen(false);
    flash?.(
      editingReferral
        ? `Pengaturan paket ${cleanCode} berhasil diperbarui.`
        : `Paket kode referral ${cleanCode} berhasil dibuat.`
    );
    await onRefresh?.();
  };

  const handleToggleActive = async (item) => {
    const { error } = await supabase
      .from("referral_codes")
      .update({ is_active: !item.is_active })
      .eq("id", item.id);

    if (error) {
      flash?.("Gagal mengubah status kode: " + error.message, "error");
      return;
    }
    flash?.(
      `Kode ${item.code} ${!item.is_active ? "diaktifkan" : "dinonaktifkan"}.`
    );
    await onRefresh?.();
  };

  const handleDeleteReferral = (item) => {
    setConfirmState({
      type: "delete-referral",
      item,
      title: `Hapus Kode Referral "${item.code}"?`,
      description: `Paket "${item.title}" akan dihapus permanen dan tidak bisa dikembalikan.`,
      confirmLabel: "Ya, Hapus Kode",
    });
  };

  const handleRemoveMember = (referralItem, member) => {
    const memberName =
      member.profiles?.full_name || member.profiles?.username || "peserta ini";
    setConfirmState({
      type: "remove-member",
      referralItem,
      member,
      title: `Keluarkan "${memberName}" dari ${referralItem.code}?`,
      description:
        "Peserta akan dikeluarkan dari paket referral ini dan akses kelas khusus di dalamnya ikut dicabut.",
      confirmLabel: "Ya, Keluarkan",
    });
  };

  const handleExecuteConfirm = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);

    if (confirmState.type === "delete-referral") {
      const { item } = confirmState;
      const { error } = await supabase
        .from("referral_codes")
        .delete()
        .eq("id", item.id);

      setConfirmLoading(false);
      setConfirmState(null);

      if (error) {
        flash?.("Gagal menghapus kode: " + error.message, "error");
        return;
      }
      flash?.(`Kode ${item.code} telah dihapus.`);
      await onRefresh?.();
      return;
    }

    if (confirmState.type === "remove-member") {
      const { referralItem, member } = confirmState;
      const memberName =
        member.profiles?.full_name || member.profiles?.username || "peserta";

      setRemovingMemberId(member.id);

      const { error } = await supabase
        .from("referral_redemptions")
        .delete()
        .eq("id", member.id);

      if (error) {
        setRemovingMemberId(null);
        setConfirmLoading(false);
        setConfirmState(null);
        flash?.("Gagal mengeluarkan peserta: " + error.message, "error");
        return;
      }

      // Cabut akses enrollments peserta pada kelas-kelas di paket ini
      // (kecuali kelas tersebut masih tercakup di paket referral lain milik peserta)
      const targetUserId = member.user_id || member.profiles?.id;
      const packageCourseIds = (referralItem.referral_code_courses || [])
        .map((rcc) => rcc.course_id || rcc.courses?.id)
        .filter(Boolean);

      if (targetUserId && packageCourseIds.length > 0) {
        const otherActiveCourseIds = new Set();
        referrals.forEach((otherRef) => {
          if (otherRef.id === referralItem.id) return;
          const stillMember = (otherRef.referral_redemptions || []).some(
            (r) => (r.user_id || r.profiles?.id) === targetUserId
          );
          if (stillMember) {
            (otherRef.referral_code_courses || []).forEach((rcc) => {
              const cid = rcc.course_id || rcc.courses?.id;
              if (cid) otherActiveCourseIds.add(cid);
            });
          }
        });

        const courseIdsToRevoke = packageCourseIds.filter(
          (cid) => !otherActiveCourseIds.has(cid)
        );

        if (courseIdsToRevoke.length > 0) {
          await supabase
            .from("enrollments")
            .delete()
            .eq("user_id", targetUserId)
            .in("course_id", courseIdsToRevoke);
        }
      }

      setRemovingMemberId(null);
      setConfirmLoading(false);
      setConfirmState(null);
      flash?.(
        `"${memberName}" berhasil dikeluarkan dari paket ${referralItem.code}.`
      );
      await onRefresh?.();
    }
  };

  const handleCopyCode = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const activeCount = referrals.filter((r) => r.is_active).length;
  const totalMembers = referrals.reduce(
    (acc, r) => acc + (r.referral_redemptions?.length || 0),
    0
  );

  const filteredReferrals = referrals.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      r.code?.toLowerCase().includes(q) ||
      r.title?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* BANNER HEADER GAYA EXECUTIVE AMBIENT GLOW */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 dark:border-[var(--border-hairline)] dark:bg-gradient-to-r dark:from-[#171412] dark:via-[#111216] dark:to-[#22121a]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
              <Ticket className="h-3.5 w-3.5" />
              <span>Manajemen Paket & Kode Referral</span>
            </div>

            <h2 className="mt-3 text-2xl font-extrabold tracking-tight">
              Kode Referral & Akses Khusus
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Kelola paket kode akses beserta tim pengajar (teacher) dan daftar
              kelas khusus di dalamnya.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Kode Referral</span>
          </button>
        </div>

        {/* Ringkasan Statistik */}
        <div className="relative mt-6 grid grid-cols-3 gap-4 border-t border-[var(--border-hairline)] pt-5 text-xs dark:border-[var(--border-hairline)]">
          <div>
            <span className="text-[var(--text-secondary)]">Total Paket Kode</span>
            <p className="mt-1 text-xl font-extrabold">{referrals.length}</p>
          </div>
          <div>
            <span className="text-[var(--text-secondary)]">Kode Aktif</span>
            <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {activeCount}
            </p>
          </div>
          <div>
            <span className="text-[var(--text-secondary)]">Total Peserta Klaim</span>
            <p className="mt-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">
              {totalMembers}
            </p>
          </div>
        </div>
      </section>

      {/* BAR PENCARIAN */}
      {referrals.length > 0 && (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
            Daftar Paket Kode Referral ({filteredReferrals.length})
          </p>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode atau nama paket..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-9 pr-3.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
            />
          </div>
        </div>
      )}

      {/* DAFTAR KARTU PAKET KODE REFERRAL */}
      {filteredReferrals.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
          <Ticket className="mx-auto h-8 w-8 text-amber-500 opacity-75" />
          <p className="mt-2.5 text-sm font-bold">
            {referrals.length === 0
              ? "Belum ada paket kode referral"
              : "Kode referral tidak ditemukan"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {referrals.length === 0
              ? "Klik tombol “Buat Kode Referral” di kanan atas untuk membuat paket pertama."
              : "Coba ubah kata kunci pencarianmu."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReferrals.map((item) => {
            const members = item.referral_redemptions || [];
            const bundledCourses = (item.referral_code_courses || [])
              .map((rcc) => rcc.courses)
              .filter(Boolean);
            const bundledTeachers = (item.referral_code_teachers || [])
              .map((rct) => rct.profiles)
              .filter(Boolean);
            const isExpanded = expandedId === item.id;
            const isExpired =
              item.expires_at && new Date(item.expires_at) < new Date();

            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-amber-500/40 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    {/* Info Kiri */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(item.id, item.code)}
                          title="Klik untuk menyalin kode"
                          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-300"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          <span>{item.code}</span>
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-70" />
                          )}
                        </button>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            !item.is_active
                              ? "bg-stone-500/15 text-stone-400"
                              : isExpired
                                ? "bg-rose-500/15 text-rose-400"
                                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          }`}
                        >
                          {!item.is_active
                            ? "Nonaktif"
                            : isExpired
                              ? "Kedaluwarsa"
                              : "Aktif"}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] dark:border-[var(--border-hairline)]">
                          <Users className="h-3 w-3" />
                          <span>
                            {members.length} / {item.max_uses || "∞"} Peserta
                          </span>
                        </span>

                        {item.expires_at && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] dark:border-[var(--border-hairline)]">
                            <Calendar className="h-3 w-3" />
                            <span>
                              s.d.{" "}
                              {new Date(item.expires_at).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-extrabold tracking-tight sm:text-lg">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Daftar Pengajar (Multi-Teacher) */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
                          <GraduationCap className="h-3.5 w-3.5 text-sky-500" />
                          <span>Pengajar ({bundledTeachers.length}):</span>
                        </span>
                        {bundledTeachers.length === 0 ? (
                          <span className="text-[11px] italic text-[var(--text-secondary)]">
                            Belum ditentukan (klik Settings)
                          </span>
                        ) : (
                          bundledTeachers.map((t) => (
                            <span
                              key={t.id}
                              className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300"
                            >
                              {t.full_name || t.username}
                            </span>
                          ))
                        )}
                      </div>

                      {/* Daftar Kelas Paket */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
                          <BookOpen className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          <span>Kelas Paket ({bundledCourses.length}):</span>
                        </span>
                        {bundledCourses.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-semibold dark:border-[var(--border-hairline)]"
                          >
                            {c.title}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Tombol Aksi Kanan: Anggota, Settings, Aktif/Nonaktif, Hapus */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : item.id)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold transition hover:border-amber-500/50 dark:border-[var(--border-hairline)]"
                      >
                        <Users className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Anggota ({members.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openSettingsModal(item)}
                        title="Pengaturan Paket Kode Referral"
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        <span>Settings</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        title={
                          item.is_active
                            ? "Nonaktifkan Kode"
                            : "Aktifkan Kode"
                        }
                        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition ${
                          item.is_active
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] dark:border-[var(--border-hairline)]"
                        }`}
                      >
                        <Power className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteReferral(item)}
                        title="Hapus Kode Referral"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 transition hover:bg-rose-500 hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Drawer Anggota Paket */}
                {isExpanded && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-4 text-xs dark:border-[var(--border-hairline)]">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Peserta yang Mengklaim Kode {item.code}
                    </p>
                    {members.length === 0 ? (
                      <p className="text-[var(--text-secondary)]">
                        Belum ada peserta yang mengklaim kode ini.
                      </p>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold">
                                {m.profiles?.full_name || "Peserta"}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-secondary)]">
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

                            <button
                              type="button"
                              disabled={removingMemberId === m.id}
                              onClick={() => handleRemoveMember(item, m)}
                              title="Keluarkan dari paket kode referral"
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-500 transition hover:bg-rose-500 hover:text-white disabled:opacity-50"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              <span>
                                {removingMemberId === m.id
                                  ? "..."
                                  : "Keluarkan"}
                              </span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* MODAL BUAT / EDIT SETTINGS PAKET KODE REFERRAL */}
      {isModalOpen &&
        createPortal(
          <div
            className="animate-impeccable-backdrop fixed inset-0 z-[999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => !saving && setIsModalOpen(false)}
          >
            <div
              className="animate-impeccable-modal flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4 dark:border-[var(--border-hairline)]">
                <div>
                  <h3 className="text-base font-extrabold">
                    {editingReferral
                      ? `Pengaturan Kode Referral (${editingReferral.code})`
                      : "Buat Paket Kode Referral Baru"}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Atur kode akses, daftar kelas, serta tim pengajar (teacher)
                    yang mendampingi paket ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="cursor-pointer rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveReferral}
                className="flex min-h-0 flex-1 flex-col text-xs"
              >
                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-semibold">
                        Kode Referral *
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          required
                          value={code}
                          onChange={(e) => setCode(e.target.value.toUpperCase())}
                          placeholder="BOOTCAMP-2026"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-xs uppercase focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                        />
                        <button
                          type="button"
                          onClick={() => setCode(generateRandomReferralCode())}
                          title="Acak Kode Otomatis"
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 font-semibold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Acak</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block font-semibold">
                        Nama Paket / Program *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Contoh: Bootcamp Fullstack Batch 1"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-semibold">
                        Kuota Peserta (Opsional)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={maxUses}
                        onChange={(e) => setMaxUses(e.target.value)}
                        placeholder="Kosong = Tanpa batas"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block font-semibold">
                        Berlaku Hingga (Opsional)
                      </label>
                      <input
                        type="date"
                        value={expiresAt}
                        onChange={(e) => setExpiresAt(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-semibold">
                      Deskripsi Singkat Paket (Opsional)
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Catatan manfaat atau keterangan batch peserta..."
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                    />
                  </div>

                  {/* Pilihan Multi-Teacher */}
                  <div>
                    <label className="mb-2 block font-semibold">
                      Tim Pengajar / Teacher Paket ({selectedTeacherIds.length}{" "}
                      dipilih)
                    </label>
                    {teachers.length === 0 ? (
                      <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)] dark:border-[var(--border-hairline)]">
                        Belum ada pengguna dengan role teacher/admin yang
                        tersedia.
                      </p>
                    ) : (
                      <div className="grid max-h-40 gap-2 overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-2 dark:border-[var(--border-hairline)]">
                        {teachers.map((t) => {
                          const checked = selectedTeacherIds.includes(t.id);
                          return (
                            <label
                              key={t.id}
                              className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 transition ${
                                checked
                                  ? "border-sky-500 bg-sky-500/10"
                                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-sky-500/40 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTeacherSelection(t.id)}
                                className="accent-sky-500"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-bold">
                                  {t.full_name || t.username || "Pengajar"}
                                </p>
                                <p className="text-[10px] uppercase text-[var(--text-secondary)]">
                                  {t.role || "teacher"}
                                  {t.username ? ` · @${t.username}` : ""}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Pilihan Kelas dalam Paket */}
                  <div>
                    <label className="mb-2 block font-semibold">
                      Kelas yang Termasuk dalam Kode Referral (
                      {selectedCourseIds.length} dipilih) *
                    </label>
                    <div className="grid max-h-44 gap-2.5 overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-2 dark:border-[var(--border-hairline)]">
                      {courses.map((c) => {
                        const checked = selectedCourseIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                              checked
                                ? "border-amber-500 bg-amber-500/10"
                                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-amber-500/40 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCourseSelection(c.id)}
                              className="mt-0.5 accent-amber-500"
                            />
                            <div className="min-w-0">
                              <p className="line-clamp-1 font-bold">{c.title}</p>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                {c.level} · {c.is_paid ? "Berbayar" : "Gratis"}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Toggle Status Aktif di dalam Settings */}
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 dark:border-[var(--border-hairline)]">
                    <div>
                      <p className="font-bold">Status Kode Referral Aktif</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Peserta baru hanya dapat mengklaim kode jika status
                        aktif.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                  </label>
                </div>

                <div className="flex shrink-0 justify-end gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold dark:border-[var(--border-hairline)]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2.5 font-bold text-white shadow-sm transition hover:bg-amber-500 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                  >
                    <span>
                      {saving
                        ? "Menyimpan..."
                        : editingReferral
                          ? "Simpan Pengaturan"
                          : "Simpan Paket Kode Referral"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* DIALOG KONFIRMASI KUSTOM */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        loading={confirmLoading}
        onConfirm={handleExecuteConfirm}
        onCancel={() => !confirmLoading && setConfirmState(null)}
      />
    </div>
  );
}