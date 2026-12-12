import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import {
  Lock,
  Mail,
  User,
  ArrowRight,
  AtSign,
  Ticket,
  Sparkles,
  ArrowLeft,
} from "lucide-react";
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

  // "login" | "register" | "forgot" | "magic"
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

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg("");
    setInfoMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      if (mode === "forgot") {
        if (!email.trim()) {
          throw new Error("Masukkan alamat email akunmu terlebih dahulu.");
        }
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/reset-password`,
          }
        );
        if (error) throw error;
        setInfoMsg(
          "Link atur ulang kata sandi telah dikirim ke emailmu. Silakan cek kotak masuk atau folder spam."
        );
        return;
      }

      if (mode === "magic") {
        if (!email.trim()) {
          throw new Error("Masukkan alamat email akunmu terlebih dahulu.");
        }
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}${redirectTo}`,
          },
        });
        if (error) throw error;
        setInfoMsg(
          "Link masuk instan (Magic Link) telah dikirim ke emailmu. Klik tautan di email untuk langsung masuk."
        );
        return;
      }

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

  const titles = {
    login: {
      heading: "Masuk ke Ruang Belajar",
      sub: "Lanjutkan progres materi dan latihan pemrogramanmu.",
      cta: "Masuk Sekarang",
    },
    register: {
      heading: "Buat Akun Peserta",
      sub: "Daftar gratis untuk menyimpan progres belajar dan mengumpulkan proyek.",
      cta: "Daftar Akun",
    },
    forgot: {
      heading: "Atur Ulang Kata Sandi",
      sub: "Masukkan email terdaftar, kami akan mengirimkan tautan untuk membuat kata sandi baru.",
      cta: "Kirim Link Reset Password",
    },
    magic: {
      heading: "Masuk Instan (Magic Link)",
      sub: "Masuk tanpa mengetik password—cukup klik tautan yang dikirim ke emailmu.",
      cta: "Kirim Link Masuk ke Email",
    },
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-5 py-12">
      <div className="animate-impeccable-rise w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-8">
        {(mode === "forgot" || mode === "magic") && (
          <button
            type="button"
            onClick={() => switchMode("login")}
            className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke halaman masuk</span>
          </button>
        )}

        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-[-0.025em]">
            {titles[mode].heading}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {titles[mode].sub}
          </p>
        </div>

        {(mode === "login" || mode === "register") && (
          <div className="mb-6 grid grid-cols-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => switchMode("login")}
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
              onClick={() => switchMode("register")}
              className={`cursor-pointer rounded-xl py-2 transition ${
                mode === "register"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Daftar Akun
            </button>
          </div>
        )}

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

          {(mode === "login" || mode === "register") && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold">Password</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="cursor-pointer text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
                  >
                    Lupa password?
                  </button>
                )}
              </div>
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
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            <span>{submitting ? "Memproses..." : titles[mode].cta}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {(mode === "login" || mode === "register") && (
          <>
            <div className="my-5 flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span>atau lanjut dengan</span>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => switchMode("magic")}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs font-semibold transition hover:border-amber-600/50"
              >
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>Masuk dengan Magic Link (Tanpa Password)</span>
              </button>

              <button
                type="button"
                onClick={handleGithubLogin}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs font-semibold transition hover:border-amber-600/50"
              >
                <GithubIcon className="h-4 w-4" />
                <span>Masuk dengan GitHub</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}