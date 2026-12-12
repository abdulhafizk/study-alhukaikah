import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Save,
  X,
  User,
  ShieldCheck,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";

export default function EditProfileModal({
  isOpen,
  userId,
  initialProfile,
  onClose,
  onSaved,
}) {
  const [activeTab, setActiveTab] = useState("profile"); // "profile" | "security"

  // State Tab Profil Publik
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [institution, setInstitution] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [saving, setSaving] = useState(false);

  // State Tab Keamanan Akun (Email & Password)
  const [currentEmail, setCurrentEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [updatingEmail, setUpdatingEmail] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [securityFeedback, setSecurityFeedback] = useState(null); // { type: "success" | "error", text }

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    setActiveTab("profile");
    setFullName(initialProfile?.full_name || "");
    setUsername(initialProfile?.username || "");
    setHeadline(initialProfile?.headline || "");
    setBio(initialProfile?.bio || "");
    setCity(initialProfile?.city || "");
    setInstitution(initialProfile?.institution || "");
    setAvatarUrl(initialProfile?.avatar_url || "");
    setGithubUrl(initialProfile?.github_url || "");
    setLinkedinUrl(initialProfile?.linkedin_url || "");
    setWebsiteUrl(initialProfile?.website_url || "");

    setNewEmail("");
    setNewPassword("");
    setConfirmPassword("");
    setSecurityFeedback(null);

    supabase.auth.getUser().then(({ data }) => {
      if (data?.user?.email) {
        setCurrentEmail(data.user.email);
      }
    });

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, initialProfile]);

  if (!isOpen) return null;

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    const cleanUsername = username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");

    if (!cleanUsername) {
      alert("Username wajib diisi (huruf kecil, angka, tanda hubung).");
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        username: cleanUsername,
        headline: headline.trim() || null,
        bio: bio.trim() || null,
        city: city.trim() || null,
        institution: institution.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        github_url: githubUrl.trim() || null,
        linkedin_url: linkedinUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
      })
      .eq("id", userId);

    setSaving(false);

    if (error) {
      if (error.code === "23505") {
        alert("Username sudah dipakai pengguna lain. Silakan pilih yang lain.");
      } else {
        alert("Gagal memperbarui profil: " + error.message);
      }
      return;
    }

    await onSaved();
    onClose();
  };

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    setSecurityFeedback(null);

    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed) return;
    if (trimmed === currentEmail.toLowerCase()) {
      setSecurityFeedback({
        type: "error",
        text: "Alamat email baru tidak boleh sama dengan email saat ini.",
      });
      return;
    }

    setUpdatingEmail(true);
    const { error } = await supabase.auth.updateUser({
      email: trimmed,
    });
    setUpdatingEmail(false);

    if (error) {
      setSecurityFeedback({
        type: "error",
        text: "Gagal memperbarui email: " + error.message,
      });
      return;
    }

    setNewEmail("");
    setSecurityFeedback({
      type: "success",
      text: `Tautan konfirmasi telah dikirim ke ${trimmed}. Klik link di email baru tersebut untuk menyelesaikan perubahan email.`,
    });
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setSecurityFeedback(null);

    if (newPassword.length < 6) {
      setSecurityFeedback({
        type: "error",
        text: "Kata sandi baru minimal 6 karakter.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setSecurityFeedback({
        type: "error",
        text: "Konfirmasi kata sandi baru tidak cocok.",
      });
      return;
    }

    setUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setUpdatingPassword(false);

    if (error) {
      setSecurityFeedback({
        type: "error",
        text: "Gagal mengubah kata sandi: " + error.message,
      });
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setSecurityFeedback({
      type: "success",
      text: "Kata sandi akun berhasil diperbarui.",
    });
  };

  return createPortal(
    <div
      className="animate-impeccable-backdrop fixed inset-0 z-[999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      onClick={() =>
        !saving && !updatingEmail && !updatingPassword && onClose()
      }
    >
      <div
        className="animate-impeccable-modal flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4 dark:border-[var(--border-hairline)]">
          <div>
            <h3 className="text-base font-extrabold tracking-tight sm:text-lg">
              Pengaturan Profil & Akun
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Kelola identitas portofolio publik, alamat email, dan kata sandi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] dark:border-[var(--border-hairline)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigasi Tab */}
        <div className="shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-6 py-2.5 dark:border-[var(--border-hairline)]">
          <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs font-bold dark:border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("profile");
                setSecurityFeedback(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition ${
                activeTab === "profile"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Profil Publik</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("security");
                setSecurityFeedback(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition ${
                activeTab === "security"
                  ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Email & Kata Sandi</span>
            </button>
          </div>
        </div>

        {/* TAB 1: FORM PROFIL PUBLIK */}
        {activeTab === "profile" && (
          <form
            onSubmit={handleSubmitProfile}
            className="flex min-h-0 flex-1 flex-col text-xs"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-semibold">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold">
                    Username (URL Profil)
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="mis. rizrmdhn"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold">
                    Headline Singkat
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Mis. Fullstack Web Developer | Mahasiswa Informatika"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold">
                    Tentang Saya (Bio)
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Ceritakan minat belajarmu atau keahlian yang sedang didalami..."
                    className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold">
                    Kota / Domisili
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mis. Yogyakarta"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold">
                    Institusi / Kampus / Perusahaan
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Mis. Universitas / Komunitas"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold">
                    URL Foto Avatar (Opsional)
                  </label>
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold">
                    URL GitHub
                  </label>
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold">
                    URL LinkedIn
                  </label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold">
                    URL Website / Portofolio (Opsional)
                  </label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://domainkamu.com"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                  />
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold transition hover:bg-[var(--bg-subtle)] dark:border-[var(--border-hairline)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2 font-bold text-white shadow-sm transition hover:bg-amber-500 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Menyimpan..." : "Simpan Profil"}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: KEAMANAN AKUN (UBAH EMAIL & PASSWORD) */}
        {activeTab === "security" && (
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
            {securityFeedback && (
              <div
                className={`flex items-start gap-2.5 rounded-2xl border p-3.5 ${
                  securityFeedback.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
                }`}
              >
                {securityFeedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <p className="leading-relaxed">{securityFeedback.text}</p>
              </div>
            )}

            {/* Form Ubah Email */}
            <form
              onSubmit={handleUpdateEmail}
              className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 dark:border-[var(--border-hairline)]"
            >
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-amber-500" />
                <div>
                  <h4 className="font-bold">Ubah Alamat Email</h4>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Email aktif saat ini:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {currentEmail || "-"}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Masukkan alamat email baru..."
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                />
                <button
                  type="submit"
                  disabled={updatingEmail || !newEmail.trim()}
                  className="shrink-0 cursor-pointer rounded-xl bg-amber-600 px-4 py-2.5 font-bold text-white transition hover:bg-amber-500 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                >
                  {updatingEmail ? "Mengirim..." : "Perbarui Email"}
                </button>
              </div>
            </form>

            {/* Form Ubah Kata Sandi */}
            <form
              onSubmit={handleUpdatePassword}
              className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 dark:border-[var(--border-hairline)]"
            >
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-amber-500" />
                <div>
                  <h4 className="font-bold">Ubah Kata Sandi</h4>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Gunakan minimal 6 karakter untuk menjaga keamanan akunmu.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kata sandi baru"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updatingPassword || !newPassword}
                  className="cursor-pointer rounded-xl bg-stone-900 px-4 py-2.5 font-bold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
                >
                  {updatingPassword ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}