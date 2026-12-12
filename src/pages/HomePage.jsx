import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowRight, ShieldCheck, Ticket } from "lucide-react";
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
      <section className="animate-impeccable-rise relative overflow-hidden rounded-[1.35rem] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 shadow-[0_18px_45px_rgba(55,45,32,0.07)] sm:p-11">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-700 via-amber-500 to-transparent dark:from-amber-400" />
        <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-700 dark:text-amber-400">
              Ruang belajar terarah
            </p>
            <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[var(--text-primary)] sm:text-5xl sm:leading-[1.08]">
              Belajar Pemrograman dari Dasar hingga Proyek Nyata
            </h1>
            <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Materi bacaan terkurasi, contoh kode interaktif, pelacakan
              progres per modul, serta ulasan tugas langsung dari pengajar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAuthenticated && hasReferral && (
              <Link
                to="/program-referral"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-600/35 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-500/15 dark:border-amber-400/30 dark:text-amber-200"
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>Program Referral</span>
              </Link>
            )}

            {(isStaff || isAdmin) && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-500/15 dark:border-emerald-400/30 dark:text-emerald-200"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isAdmin ? "Studio Admin" : "Studio Pengajar"}</span>
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                <span>Dashboard Belajar</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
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
                  aria-pressed={active}
                  onClick={() => setSelectedLevel(level)}
                  className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-amber-700 text-white dark:bg-amber-400 dark:text-stone-950"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-amber-600/40 hover:text-[var(--text-primary)]"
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
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition focus:border-amber-600 focus:outline-none dark:focus:border-amber-400"
            />
          </div>
        </div>

        {/* Grid Katalog */}
        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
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
          <div className="mt-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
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
