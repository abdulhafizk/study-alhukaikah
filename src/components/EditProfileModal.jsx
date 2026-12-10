import { useEffect, useState } from "react";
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
              Identitas Publik
            </p>
            <h3 className="text-lg font-bold">Edit Profil Pengguna</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[var(--border-hairline)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 text-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Nama Lengkap</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">
                Username (URL Profil)
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="mis. rizrmdhn"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">
                Headline Singkat
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Mis. Fullstack Web Developer | Mahasiswa Informatika"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">Tentang Saya (Bio)</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ceritakan minat belajarmu atau keahlian yang sedang didalami..."
                className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">Kota / Domisili</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mis. Yogyakarta"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">
                Institusi / Kampus / Perusahaan
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Mis. Universitas / Komunitas"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">
                URL Foto Avatar (Opsional)
              </label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">URL GitHub</label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">URL LinkedIn</label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-4 py-2 font-semibold hover:bg-[var(--bg-subtle)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2 font-semibold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Menyimpan..." : "Simpan Profil"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}