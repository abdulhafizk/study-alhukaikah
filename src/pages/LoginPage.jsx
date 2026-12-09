import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Lock, Mail, User, ArrowRight, AtSign, Ticket } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";

function GithubIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { isAuthenticated, signIn, signUp, signInWithGithub } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/dashboard";

  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      if (mode === "login") {
        await signIn({ email, password });
        navigate(redirectTo, { replace: true });
      } else {
        if (!fullName.trim()) {
          throw new Error("Nama lengkap wajib diisi.");
        }

        const cleanUsername = username
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "");

        if (cleanUsername.length < 3) {
          throw new Error(
            "Username minimal 3 karakter (hanya huruf kecil, angka, - atau _)."
          );
        }

        // Cek ketersediaan username di tabel profiles
        const { data: existingUser } = await supabase
          .from("profiles")
          .select("id")
          .ilike("username", cleanUsername)
          .maybeSingle();

        if (existingUser) {
          throw new Error(
            `Username "@${cleanUsername}" sudah dipakai. Silakan pilih username lain.`
          );
        }

        const res = await signUp({
          email,
          password,
          fullName: fullName.trim(),
          username: cleanUsername,
        });

        // Jika sesi langsung aktif dan peserta mengisi kode referral, otomatis klaim paketnya
        if (res?.session) {
          if (referralCode.trim()) {
            const { error: refErr } = await supabase.rpc(
              "redeem_referral_code",
              {
                input_code: referralCode.trim(),
              }
            );
            if (refErr) {
              alert(
                "Akun berhasil dibuat, namun kode referral gagal diklaim: " +
                  refErr.message
              );
            }
          }
          navigate(redirectTo, { replace: true });
        } else {
          setInfoMsg(
            "Pendaftaran berhasil. Silakan cek email untuk verifikasi akun sebelum masuk."
          );
          setMode("login");
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || "Terjadi kesalahan saat memproses akun.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGithubLogin = async () => {
    setErrorMsg("");
    try {
      await signInWithGithub();
    } catch (err) {
      setErrorMsg(err?.message || "Gagal menghubungkan akun GitHub.");
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-5 py-12">
      <div className="w-full rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-8">
        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
            study.alhukaikah.my.id
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight">
            {mode === "login" ? "Masuk ke Ruang Belajar" : "Buat Akun Peserta"}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {mode === "login"
              ? "Lanjutkan progres materi dan latihan pemrogramanmu."
              : "Daftar gratis untuk menyimpan progres belajar dan mengumpulkan proyek."}
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`cursor-pointer rounded-xl py-2 transition ${
              mode === "login"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`cursor-pointer rounded-xl py-2 transition ${
              mode === "register"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap peserta"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Username (URL Profil Publik)
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={username}
                    onChange={(e) =>
                      setUsername(
                        e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "")
                      )
                    }
                    placeholder="rizrmdhn"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
                {username && (
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Profil publik: study.alhukaikah.my.id/users/
                    <strong className="text-amber-700 dark:text-amber-400">
                      {username}
                    </strong>
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Kode Referral Paket Kelas (Opsional)
                </label>
                <div className="relative">
                  <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) =>
                      setReferralCode(e.target.value.toUpperCase())
                    }
                    placeholder="Contoh: BOOTCAMP-2026"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 font-mono text-sm uppercase focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            <span>
              {submitting
                ? "Memproses..."
                : mode === "login"
                  ? "Masuk Sekarang"
                  : "Daftar Akun"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
          <div className="h-px flex-1 bg-[var(--border-hairline)]" />
          <span>atau lanjut dengan</span>
          <div className="h-px flex-1 bg-[var(--border-hairline)]" />
        </div>

        <button
          type="button"
          onClick={handleGithubLogin}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs font-semibold transition hover:border-amber-600/50"
        >
          <GithubIcon className="h-4 w-4" />
          <span>Masuk dengan GitHub</span>
        </button>
      </div>
    </div>
  );
}
