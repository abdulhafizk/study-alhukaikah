import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Sparkles, ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import CourseCard from "../components/course/CourseCard";

const LEVELS = ["Semua", "Beginner", "Intermediate", "Advanced"];

export default function HomePage() {
  const { user, isAuthenticated, isAdmin, isStaff } = useAuth();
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
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      {/* Hero Editorial */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>study.alhukaikah.my.id</span>
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem]">
              Belajar pemrograman dengan{" "}
              <span className="font-editorial text-4xl font-normal italic text-amber-700 dark:text-amber-400 sm:text-5xl">
                alur yang terstruktur
              </span>
            </h1>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Materi praktis dari dasar hingga proyek nyata, dilengkapi pelacakan
              progres per modul dan ulasan tugas kode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                <span>Dashboard Belajar</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                <span>Masuk / Daftar Akun</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}

            {(isStaff || isAdmin) && (
              <Link
                to="/admin"
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-semibold transition hover:border-amber-600/45"
              >
                {isAdmin ? "Studio Admin" : "Studio Pengajar"}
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
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
              className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-10 pr-4 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Grid Katalog */}
        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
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
          <div className="mt-8 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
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