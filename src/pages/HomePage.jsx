import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Sparkles, ArrowRight, ShieldCheck, Ticket } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import CourseCard from "../components/course/CourseCard";

const LEVELS = ["Semua", "Beginner", "Intermediate", "Advanced"];

export default function HomePage() {
  const { user, isAuthenticated, isAdmin, isStaff, hasReferral } = useAuth();
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadCatalog = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("courses")
        .select(
          `
          id,
          slug,
          title,
          description,
          level,
          thumbnail_url,
          is_paid,
          price,
          discount_price,
          is_private,
          created_at,
          teacher:profiles!courses_teacher_id_fkey ( id, full_name, username, avatar_url ),
          chapters (
            id,
            lessons ( id )
          )
        `
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (!isMounted) return;
      if (error) {
        console.error("Gagal memuat katalog kelas:", error.message);
      } else {
        setCourses(data || []);
      }

      if (user?.id) {
        const { data: enrollData } = await supabase
          .from("enrollments")
          .select("course_id")
          .eq("user_id", user.id);

        if (isMounted && enrollData) {
          setEnrolledIds(new Set(enrollData.map((item) => item.course_id)));
        }
      } else {
        setEnrolledIds(new Set());
      }

      if (isMounted) setLoading(false);
    };

    loadCatalog();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      const matchLevel =
        selectedLevel === "Semua" || course.level === selectedLevel;
      const matchQuery =
        !q ||
        course.title?.toLowerCase().includes(q) ||
        course.description?.toLowerCase().includes(q) ||
        course.teacher?.full_name?.toLowerCase().includes(q);
      return matchLevel && matchQuery;
    });
  }, [courses, selectedLevel, searchQuery]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Hero Banner Gaya Executive Ambient Glow */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-10 dark:border-white/10 dark:bg-gradient-to-r dark:from-[#171412] dark:via-[#111216] dark:to-[#22121a]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>study.alhukaikah.my.id · Kurikulum Terstruktur</span>
            </div>

            <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Belajar Pemrograman dari Dasar hingga Proyek Nyata
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Materi bacaan terkurasi, contoh kode interaktif, pelacakan
              progres per modul, serta ulasan tugas langsung dari pengajar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAuthenticated && hasReferral && (
              <Link
                to="/program-referral"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>Program Referral</span>
              </Link>
            )}

            {(isStaff || isAdmin) && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isAdmin ? "Studio Admin" : "Studio Pengajar"}</span>
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_25px_rgba(245,158,11,0.35)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
              >
                <span>Dashboard Belajar</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_25px_rgba(245,158,11,0.35)] transition hover:bg-amber-500 dark:bg-amber-400 dark:text-stone-950"
              >
                <span>Masuk / Daftar Akun</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Bar Filter & Pencarian */}
      <section className="mt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div
            role="group"
            aria-label="Filter level kelas"
            className="flex flex-wrap gap-2"
          >
            {LEVELS.map((level) => {
              const active = selectedLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSelectedLevel(level)}
                  className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-amber-600 text-white shadow-[0_0_16px_rgba(245,158,11,0.28)] dark:bg-amber-400 dark:text-stone-950"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:border-white/10 dark:bg-[#111216]"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kelas atau pengajar..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-10 pr-4 text-xs focus:border-amber-500 focus:outline-none dark:border-white/10 dark:bg-[#111216]"
            />
          </div>
        </div>

        {/* Grid Katalog */}
        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] dark:border-white/10 dark:bg-[#111216]"
              />
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                isEnrolled={enrolledIds.has(course.id)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center dark:border-white/10 dark:bg-[#111216]">
            <p className="text-sm font-semibold">
              Belum ada kelas yang cocok dengan filter saat ini.
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Coba ubah kata kunci pencarian atau pilih level “Semua”.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}