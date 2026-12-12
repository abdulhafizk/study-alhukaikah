import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  Globe,
  MapPin,
  Share2,
  UserCheck,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";

export default function PublicProfilePage({ onOpenEditProfile }) {
  const { username } = useParams();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [reviewedTasks, setReviewedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("academies"); // "academies" | "projects"
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchPublicProfile = async () => {
      setLoading(true);

      // 1. Cari user berdasarkan username (case-insensitive)
      const { data: prof, error } = await supabase
        .from("profiles")
        .select("*")
        .ilike("username", username)
        .maybeSingle();

      if (!isMounted) return;
      if (error || !prof) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setProfile(prof);

      // 2. Ambil daftar kelas yang diikuti user tersebut
      const [{ data: enrollData }, { data: progressData }, { data: subData }] =
        await Promise.all([
          supabase
            .from("enrollments")
            .select(
              `
              id, enrolled_at,
              courses (
                id, slug, title, level, thumbnail_url, is_paid,
                chapters (
                  id,
                  lessons ( id )
                )
              )
            `
            )
            .eq("user_id", prof.id)
            .order("enrolled_at", { ascending: false }),
          supabase
            .from("lesson_progress")
            .select("lesson_id")
            .eq("user_id", prof.id)
            .eq("is_completed", true),
          supabase
            .from("submissions")
            .select(
              `
              id, repo_or_demo_url, submitted_at,
              lessons ( title, chapters ( courses ( title, slug ) ) )
            `
            )
            .eq("user_id", prof.id)
            .eq("status", "reviewed")
            .order("submitted_at", { ascending: false }),
        ]);

      if (!isMounted) return;

      const completedSet = new Set(
        (progressData || []).map((p) => p.lesson_id)
      );

      const normalizedCourses = (enrollData || [])
        .filter((e) => e.courses)
        .map((e) => {
          const c = e.courses;
          const allLessonIds = (c.chapters || []).flatMap((ch) =>
            (ch.lessons || []).map((l) => l.id)
          );
          const totalCount = allLessonIds.length;
          const doneCount = allLessonIds.filter((id) =>
            completedSet.has(id)
          ).length;
          const percentage =
            totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

          return {
            enrollmentId: e.id,
            enrolledAt: e.enrolled_at,
            ...c,
            doneCount,
            totalCount,
            percentage,
            isGraduated: totalCount > 0 && doneCount === totalCount,
          };
        });

      setCourses(normalizedCourses);
      setReviewedTasks(subData || []);
      setLoading(false);
    };

    fetchPublicProfile();
    return () => {
      isMounted = false;
    };
  }, [username]);

  const handleCopyProfileUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-[var(--text-secondary)]">
        Memuat profil pengguna...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-base font-bold">Pengguna tidak ditemukan</p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Username <strong>@{username}</strong> belum terdaftar di platform ini.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-full bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white dark:bg-amber-400 dark:text-stone-950"
        >
          Kembali ke Katalog Kelas
        </Link>
      </div>
    );
  }

  const isOwnProfile = user?.id === profile.id;
  const graduatedCount = courses.filter((c) => c.isGraduated).length;
  const initials = (profile.full_name || profile.username || "U")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      {/* HEADER BANNER PROFIL */}
      <section className="animate-impeccable-rise overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {/* Sampul Atas */}
        <div className="h-28 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:h-36" />

        <div className="px-6 pb-7 sm:px-8">
          <div className="-mt-12 flex flex-col justify-between gap-4 sm:-mt-14 sm:flex-row sm:items-end">
            {/* Avatar + Nama */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="h-24 w-24 rounded-2xl border-4 border-[var(--bg-surface)] bg-[var(--bg-canvas)] object-cover sm:h-28 sm:w-28"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-[var(--bg-surface)] bg-amber-500/20 text-2xl font-extrabold text-amber-800 dark:text-amber-300 sm:h-28 sm:w-28">
                  {initials}
                </div>
              )}

              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold sm:text-2xl">
                    {profile.full_name || profile.username}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <UserCheck className="h-3 w-3" />
                    <span>@{profile.username}</span>
                  </span>
                </div>

                {profile.headline && (
                  <p className="mt-1 text-xs font-medium text-[var(--text-primary)] sm:text-sm">
                    {profile.headline}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                  {profile.institution && (
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>{profile.institution}</span>
                    </span>
                  )}
                  {profile.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{profile.city}</span>
                    </span>
                  )}
                  {profile.created_at && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        Bergabung{" "}
                        {new Date(profile.created_at).toLocaleDateString(
                          "id-ID",
                          { month: "long", year: "numeric" }
                        )}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Tombol Bagikan & Edit Profil */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyProfileUrl}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold transition hover:border-amber-500"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-500">Link Tersalin</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Bagikan Profil</span>
                  </>
                )}
              </button>

              {isOwnProfile && (
                <Link
                  to="/dashboard?editProfile=1"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
                >
                  Edit Profil
                </Link>
              )}
            </div>
          </div>

          {/* Bio & Tautan Portofolio */}
          {(profile.bio ||
            profile.github_url ||
            profile.linkedin_url ||
            profile.website_url) && (
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              {profile.bio && (
                <p className="max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {profile.bio}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-semibold hover:border-amber-500"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-semibold hover:border-amber-500"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profile.website_url && (
                  <a
                    href={profile.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-semibold hover:border-amber-500"
                  >
                    <Globe className="h-3 w-3" />
                    <span>Website</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Ringkasan Angka Akademi */}
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-hairline)] pt-5 sm:max-w-md">
            <div>
              <p className="text-lg font-extrabold">{courses.length}</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Kelas Diikuti
              </p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-emerald-500">
                {graduatedCount}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Lulus Akademi
              </p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-amber-500">
                {reviewedTasks.length}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Proyek Lulus
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TAB NAVIGASI PROFIL (AKADEMI & KARYA) */}
      <div className="mt-7 flex items-center gap-2 border-b border-[var(--border-hairline)] pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("academies")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            activeTab === "academies"
              ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Akademi ({courses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("projects")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            activeTab === "projects"
              ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <FileCode2 className="h-3.5 w-3.5" />
          <span>Proyek Lulus ({reviewedTasks.length})</span>
        </button>
      </div>

      {/* KONTEN TAB */}
      <div className="mt-6">
        {activeTab === "academies" ? (
          courses.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
              Belum ada kelas akademi yang diikuti.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => (
                <Link
                  key={c.enrollmentId}
                  to={`/kelas/${c.slug}`}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:-translate-y-0.5 hover:border-amber-600/55"
                >
                  <div>
                    <div className="relative h-36 bg-[var(--bg-subtle)]">
                      {c.thumbnail_url ? (
                        <img
                          src={c.thumbnail_url}
                          alt={c.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <BookOpen className="h-8 w-8 opacity-25" />
                        </div>
                      )}

                      {c.isGraduated ? (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold text-white shadow">
                          <Award className="h-3 w-3" />
                          <span>Lulus</span>
                        </span>
                      ) : (
                        <span className="absolute right-3 top-3 rounded-full bg-stone-950/80 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
                          Progres {c.percentage}%
                        </span>
                      )}
                    </div>

                    <div className="p-5">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {c.level}
                      </span>
                      <h2 className="mt-1 line-clamp-2 text-sm font-bold group-hover:text-amber-700 dark:group-hover:text-amber-400">
                        {c.title}
                      </h2>

                      <div className="mt-4">
                        <div className="mb-1 flex justify-between text-[11px] text-[var(--text-secondary)]">
                          <span>
                            {c.doneCount}/{c.totalCount} modul
                          </span>
                          <span className="font-bold">{c.percentage}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className={`h-full rounded-full ${
                              c.isGraduated ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                            style={{ width: `${c.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-5 py-3 text-[11px] text-[var(--text-secondary)]">
                    <span>
                      Terdaftar{" "}
                      {new Date(c.enrolledAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      Silabus →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : reviewedTasks.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
            Belum ada proyek yang lulus review mentor.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {reviewedTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Lulus Review</span>
                  </span>
                  <h3 className="mt-2 text-sm font-bold">
                    {task.lessons?.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Kelas: {task.lessons?.chapters?.courses?.title}
                  </p>
                </div>

                <a
                  href={task.repo_or_demo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-semibold hover:border-amber-500"
                >
                  <span>Lihat Karya</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}