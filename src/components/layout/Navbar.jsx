import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Moon,
  Sun,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  User,
  Ticket,
  GraduationCap,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

export default function Navbar({ isDark, onToggleTheme }) {
  const {
    isAuthenticated,
    isAdmin,
    isStaff,
    hasReferral,
    profile,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const profilePath = profile?.username
    ? `/users/${profile.username}`
    : "/dashboard?editProfile=1";

  const navLinkClass = (active) =>
    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
      active
        ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 shadow-[0_1px_14px_rgba(38,32,24,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="font-display inline-flex items-center gap-2.5 text-[15px] font-bold tracking-tight text-[var(--text-primary)]"
          >
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-stone-900 text-[11px] font-extrabold text-white shadow-sm dark:bg-amber-400 dark:text-stone-950">
              SA
            </span>
            <span>
              study
              <span className="text-orange-700 dark:text-amber-400">
                .alhukaikah
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1.5 text-xs font-semibold sm:flex"
          >
            <Link to="/" className={navLinkClass(pathname === "/")}>
              Katalog Kelas
            </Link>

            {isAuthenticated && (
              <Link
                to="/dashboard"
                className={navLinkClass(pathname.startsWith("/dashboard"))}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Dashboard</span>
              </Link>
            )}

            {isAuthenticated && hasReferral && (
              <Link
                to="/program-referral"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition ${
                  pathname.startsWith("/program-referral")
                    ? "border-amber-600/45 bg-amber-500/15 text-amber-900 dark:text-amber-200"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                }`}
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>Program Referral</span>
              </Link>
            )}

            {isStaff && (
              <>
                <Link
                  to="/ruang-pengajar"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition ${
                    pathname.startsWith("/ruang-pengajar")
                      ? "border-sky-600/45 bg-sky-500/15 text-sky-900 dark:text-sky-200"
                      : "border-sky-500/35 bg-sky-500/10 text-sky-800 hover:bg-sky-500/20 dark:text-sky-300"
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Ruang Pengajar</span>
                </Link>

                <Link
                  to="/admin"
                  className={navLinkClass(pathname.startsWith("/admin"))}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                  <span className="text-amber-800 dark:text-amber-300">
                    {isAdmin ? "Studio Admin" : "Studio Pengajar"}
                  </span>
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Ubah tema"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to={profilePath}
                title="Lihat Profil Publik"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-amber-500/50 hover:text-[var(--text-primary)]"
              >
                <User className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span className="hidden max-w-[140px] truncate md:inline">
                  {profile?.full_name || "Profil Saya"}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold transition hover:border-red-500/40 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-stone-800 dark:bg-amber-400 dark:text-stone-950"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
