import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Save, X } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function EditProfileModal({
  isOpen,
  userId,
  initialProfile,
  onClose,
  onSaved,
}) {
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

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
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
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, initialProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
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

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      onClick={() => !saving && onClose()}
    >
      <div
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl dark:border-white/10 dark:bg-[#111216]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4 dark:border-white/10">
          <div>
            <h3 className="text-base font-extrabold tracking-tight sm:text-lg">
              Edit Profil Pengguna
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Perbarui informasi identitas dan tautan portofolio publikmu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] dark:border-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form dengan Area Isi yang Dapat Di-scroll */}
        <form
          onSubmit={handleSubmit}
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-semibold">URL GitHub</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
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
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 focus:border-amber-500 focus:outline-none dark:border-white/10"
                />
              </div>
            </div>
          </div>

          {/* Footer Tombol Aksi */}
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4 dark:border-white/10 dark:bg-[#111216]">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold transition hover:bg-[var(--bg-subtle)] dark:border-white/10"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2 font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.35)] transition hover:bg-amber-500 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Menyimpan..." : "Simpan Profil"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}