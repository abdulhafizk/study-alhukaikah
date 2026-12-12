import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Search,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  UserMinus,
  ExternalLink,
  Ticket,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";
import ConfirmDialog from "../ui/ConfirmDialog";
import { supabase } from "../../lib/supabase";

export default function StudentsTab({
  courses = [],
  enrollments = [],
  courseFilter = "all",
  setCourseFilter,
  onRefreshEnrollments,
  flash,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const [allProfilesMap, setAllProfilesMap] = useState({});
  const [referralLinks, setReferralLinks] = useState([]); // { userId, code, referralId, redemptionId, redeemedAt, courseIds }
  const [progressMap, setProgressMap] = useState({});

  useEffect(() => {
    let active = true;
    const loadAllAccessData = async () => {
      const [{ data: redemptions }, { data: progs }] = await Promise.all([
        supabase
          .from("referral_redemptions")
          .select(
            `
            id, user_id, redeemed_at,
            referral_codes (
              id, code, is_active,
              referral_code_courses ( course_id )
            )
          `
          ),
        supabase
          .from("lesson_progress")
          .select("user_id, lesson_id")
          .eq("is_completed", true),
      ]);

      if (!active) return;

      const parsedRefs = (redemptions || []).map((r) => ({
        redemptionId: r.id,
        userId: r.user_id,
        redeemedAt: r.redeemed_at,
        referralId: r.referral_codes?.id,
        code: r.referral_codes?.code,
        courseIds: (r.referral_codes?.referral_code_courses || [])
          .map((c) => c.course_id)
          .filter(Boolean),
      }));
      setReferralLinks(parsedRefs);

      const allUserIds = [
        ...new Set([
          ...enrollments.map((e) => e.user_id),
          ...parsedRefs.map((r) => r.userId),
        ]),
      ].filter(Boolean);

      if (allUserIds.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, role, full_name, username")
          .in("id", allUserIds);

        if (active && profs) {
          const pMap = {};
          profs.forEach((p) => {
            pMap[p.id] = p;
          });
          setAllProfilesMap(pMap);
        }
      }

      const prMap = {};
      (progs || []).forEach((pr) => {
        if (!prMap[pr.user_id]) prMap[pr.user_id] = new Set();
        prMap[pr.user_id].add(pr.lesson_id);
      });
      setProgressMap(prMap);
    };

    loadAllAccessData();
    return () => {
      active = false;
    };
  }, [enrollments]);

  const coursesById = useMemo(() => {
    const map = {};
    courses.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [courses]);

  const courseLessonIdsMap = useMemo(() => {
    const map = {};
    courses.forEach((c) => {
      map[c.id] = (c.chapters || []).flatMap((ch) =>
        (ch.lessons || []).map((l) => l.id)
      );
    });
    return map;
  }, [courses]);

  // Gabungkan akses dari enrollments reguler DAN paket referral
  const groupedStudents = useMemo(() => {
    const map = new Map();

    const ensurePerson = (uid, fallbackProfile = {}, joinedAt = null) => {
      if (!map.has(uid)) {
        const prof = allProfilesMap[uid] || fallbackProfile;
        const userRefs = referralLinks.filter((r) => r.userId === uid);
        map.set(uid, {
          userId: uid,
          fullName: prof.full_name || "Pengguna",
          username: prof.username || "",
          role: prof.role || "student",
          referralCodes: [...new Set(userRefs.map((r) => r.code).filter(Boolean))],
          courseAccessMap: new Map(), // courseId -> detail akses
          latestJoinedAt: joinedAt || new Date().toISOString(),
        });
      }
      return map.get(uid);
    };

    // 1. Masukkan dari enrollments
    enrollments.forEach((enr) => {
      const person = ensurePerson(enr.user_id, enr.profiles, enr.enrolled_at);
      person.courseAccessMap.set(enr.course_id, {
        enrollmentId: enr.id,
        courseId: enr.course_id,
        course: enr.courses || coursesById[enr.course_id],
        enrolledAt: enr.enrolled_at,
        viaReferralCode: null,
      });
    });

    // 2. Masukkan & tandai akses dari referral_redemptions
    referralLinks.forEach((ref) => {
      const person = ensurePerson(ref.userId, {}, ref.redeemedAt);
      ref.courseIds.forEach((cid) => {
        const existing = person.courseAccessMap.get(cid);
        if (existing) {
          existing.viaReferralCode = ref.code;
        } else {
          person.courseAccessMap.set(cid, {
            enrollmentId: null,
            courseId: cid,
            course: coursesById[cid],
            enrolledAt: ref.redeemedAt,
            viaReferralCode: ref.code,
          });
        }
      });
    });

    return Array.from(map.values())
      .map((p) => {
        const allItems = Array.from(p.courseAccessMap.values()).filter(
          (item) => item.course
        );
        const items =
          courseFilter === "all"
            ? allItems
            : allItems.filter((item) => item.courseId === courseFilter);
        return { ...p, items };
      })
      .filter((p) => {
        if (p.items.length === 0) return false;
        if (roleFilter === "student" && p.role !== "student") return false;
        if (roleFilter === "staff" && p.role === "student") return false;

        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q) ||
          p.items.some((i) => i.course?.title?.toLowerCase().includes(q))
        );
      });
  }, [
    enrollments,
    referralLinks,
    allProfilesMap,
    coursesById,
    courseFilter,
    roleFilter,
    searchQuery,
  ]);

  const handleConfirmRemove = async () => {
    if (!confirmTarget) return;
    const { access, userId } = confirmTarget;
    setRemovingId(`${userId}-${access.courseId}`);

    if (access.enrollmentId) {
      const { error } = await supabase
        .from("enrollments")
        .delete()
        .eq("id", access.enrollmentId);

      if (error) {
        setRemovingId(null);
        setConfirmTarget(null);
        flash?.("Gagal mencabut akses: " + error.message, "error");
        return;
      }
    }

    setRemovingId(null);
    setConfirmTarget(null);
    flash?.("Akses kelas reguler berhasil dicabut.");
    await onRefreshEnrollments?.();
  };

  return (
    <div className="space-y-5">
      {/* HEADER + SEARCH */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Daftar Anggota & Peserta ({groupedStudents.length} Orang)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Mencakup peserta kelas reguler maupun anggota paket kode referral.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau @username..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3.5 text-xs focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold focus:border-amber-500 focus:outline-none dark:border-[var(--border-hairline)]"
            >
              <option value="all">Semua Peran</option>
              <option value="student">Hanya Peserta (Student)</option>
              <option value="staff">Admin & Teacher</option>
            </select>
          </div>
        </div>

        {/* PILL FILTER PER KELAS */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto border-t border-[var(--border-hairline)] pt-4 dark:border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setCourseFilter?.("all")}
            className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              courseFilter === "all"
                ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                : "border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:border-[var(--border-hairline)]"
            }`}
          >
            Semua Kelas
          </button>

          {courses.map((c) => {
            const active = courseFilter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCourseFilter?.(c.id)}
                className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-amber-600 text-white dark:bg-amber-400 dark:text-stone-950"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:border-[var(--border-hairline)]"
                }`}
              >
                {c.title}
              </button>
            );
          })}
        </div>
      </section>

      {/* DAFTAR ORANG */}
      {groupedStudents.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
          <Users className="mx-auto h-8 w-8 text-amber-500 opacity-75" />
          <p className="mt-2.5 text-sm font-bold">
            Tidak ada peserta yang cocok
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Coba pilih tab “Semua Kelas” atau ubah filter peran di atas.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedStudents.map((person) => {
            const isExpanded = expandedUserId === person.userId;
            const initials = person.fullName
              .split(" ")
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase();

            return (
              <article
                key={person.userId}
                className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-amber-500/40 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
              >
                <div
                  onClick={() =>
                    setExpandedUserId(isExpanded ? null : person.userId)
                  }
                  className="flex cursor-pointer flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/15 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                      {initials || "US"}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold">{person.fullName}</h3>

                        {person.role === "admin" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                            <ShieldCheck className="h-3 w-3" />
                            Admin
                          </span>
                        )}
                        {person.role === "teacher" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-400">
                            <GraduationCap className="h-3 w-3" />
                            Teacher
                          </span>
                        )}
                        {person.role === "student" && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                            Peserta
                          </span>
                        )}

                        {person.referralCodes.map((code) => (
                          <span
                            key={code}
                            className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300"
                          >
                            <Ticket className="h-2.5 w-2.5" />
                            {code}
                          </span>
                        ))}

                        {person.username && (
                          <Link
                            to={`/users/${person.username}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 text-[11px] text-[var(--text-secondary)] hover:text-amber-400"
                          >
                            <span>@{person.username}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Mengikuti{" "}
                        <span className="font-semibold text-[var(--text-primary)]">
                          {person.items.map((i) => i.course?.title).join(", ")}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1 text-xs font-bold dark:border-[var(--border-hairline)]">
                      <BookOpen className="h-3 w-3 text-amber-400" />
                      <span>{person.items.length} Kelas</span>
                    </span>

                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] dark:border-[var(--border-hairline)]"
                    >
                      <span>{isExpanded ? "Tutup" : "Detail"}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-4 sm:px-6 dark:border-[var(--border-hairline)]">
                    <div className="space-y-2.5">
                      {person.items.map((item) => {
                        const totalLessonIds =
                          courseLessonIdsMap[item.courseId] || [];
                        const userCompletedSet =
                          progressMap[person.userId] || new Set();
                        const doneCount = totalLessonIds.filter((id) =>
                          userCompletedSet.has(id)
                        ).length;
                        const percent =
                          totalLessonIds.length > 0
                            ? Math.round(
                                (doneCount / totalLessonIds.length) * 100
                              )
                            : 0;
                        const itemKey = `${person.userId}-${item.courseId}`;

                        return (
                          <div
                            key={itemKey}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]"
                          >
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold">
                                  {item.course?.title}
                                </span>

                                {item.viaReferralCode ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                    <Ticket className="h-2.5 w-2.5" />
                                    Paket {item.viaReferralCode}
                                  </span>
                                ) : (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      item.course?.is_paid
                                        ? "bg-amber-500/15 text-amber-300"
                                        : "bg-emerald-500/15 text-emerald-300"
                                    }`}
                                  >
                                    {item.course?.is_paid ? "Berbayar" : "Gratis"}
                                  </span>
                                )}

                                {item.enrolledAt && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                                    <Calendar className="h-3 w-3" />
                                    {new Date(
                                      item.enrolledAt
                                    ).toLocaleDateString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>
                                )}
                              </div>

                              <div className="flex max-w-xs items-center gap-2.5">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                                  <div
                                    className="h-full rounded-full bg-emerald-400 transition-all"
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                  {percent}% ({doneCount}/{totalLessonIds.length}{" "}
                                  modul)
                                </span>
                              </div>
                            </div>

                            {item.viaReferralCode ? (
                              <span className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-300">
                                Kelola via tab Kode Referral
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={removingId === itemKey}
                                onClick={() =>
                                  setConfirmTarget({
                                    access: item,
                                    userId: person.userId,
                                    fullName: person.fullName,
                                  })
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-400 transition hover:bg-rose-500 hover:text-white disabled:opacity-50"
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                                <span>
                                  {removingId === itemKey
                                    ? "Mencabut..."
                                    : "Cabut Akses"}
                                </span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget
            ? `Cabut Akses "${confirmTarget.fullName}"?`
            : "Cabut Akses Kelas?"
        }
        description={
          confirmTarget
            ? `Peserta akan dikeluarkan dari kelas "${confirmTarget.access.course?.title || "ini"}".`
            : ""
        }
        confirmLabel="Ya, Cabut Akses"
        loading={Boolean(removingId)}
        onConfirm={handleConfirmRemove}
        onCancel={() => !removingId && setConfirmTarget(null)}
      />
    </div>
  );
}