import { useState } from "react";
import { Search, UserMinus } from "lucide-react";
import { supabase } from "../../lib/supabase";
import ConfirmDialog from "./ConfirmDialog";

export default function StudentsTab({
  courses,
  enrollments,
  courseFilter,
  setCourseFilter,
  onRefreshEnrollments,
  flash,
}) {
  const [search, setSearch] = useState("");
  const [kickTarget, setKickTarget] = useState(null); // { id, studentName, courseTitle }
  const [kicking, setKicking] = useState(false);

  const handleConfirmKick = async () => {
    if (!kickTarget) return;
    setKicking(true);

    const { error } = await supabase
      .from("enrollments")
      .delete()
      .eq("id", kickTarget.id);

    setKicking(false);

    if (error) {
      alert("Gagal mengeluarkan peserta: " + error.message);
      return;
    }

    setKickTarget(null);
    await onRefreshEnrollments();
    flash("Peserta telah dikeluarkan dari kelas.");
  };

  const filteredEnrollments = enrollments.filter((item) => {
    const matchCourse =
      courseFilter === "all" || item.course_id === courseFilter;
    const keyword = search.trim().toLowerCase();
    const matchSearch =
      !keyword ||
      (item.profiles?.full_name || "").toLowerCase().includes(keyword) ||
      (item.profiles?.username || "").toLowerCase().includes(keyword) ||
      (item.courses?.title || "").toLowerCase().includes(keyword);
    return matchCourse && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold">
            Daftar Peserta Terdaftar ({filteredEnrollments.length})
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Pantau peserta yang bergabung pada kelas gratis maupun berbayar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama / username..."
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
          >
            <option value="all">Semua Kelas ({enrollments.length})</option>
            {courses.map((c) => {
              const count = enrollments.filter(
                (e) => e.course_id === c.id
              ).length;
              return (
                <option key={c.id} value={c.id}>
                  {c.title} ({count})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {filteredEnrollments.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
          Belum ada peserta yang terdaftar sesuai filter saat ini.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-6 py-3.5">Peserta</th>
                  <th className="px-6 py-3.5">Kelas Diikuti</th>
                  <th className="px-6 py-3.5">Tipe</th>
                  <th className="px-6 py-3.5">Tanggal Bergabung</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredEnrollments.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-[var(--bg-subtle)]/30"
                  >
                    <td className="px-6 py-4">
                      <p className="font-bold">
                        {item.profiles?.full_name || "Peserta"}
                      </p>
                      {item.profiles?.username && (
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          @{item.profiles.username}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 font-semibold text-amber-700 dark:text-amber-400">
                      {item.courses?.title || "Kelas"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          item.courses?.is_paid
                            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {item.courses?.is_paid ? "Berbayar" : "Gratis"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                      {item.enrolled_at
                        ? new Date(item.enrolled_at).toLocaleDateString(
                            "id-ID",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            }
                          )
                        : "-"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setKickTarget({
                            id: item.id,
                            studentName:
                              item.profiles?.full_name || "Peserta ini",
                            courseTitle:
                              item.courses?.title || "kelas tersebut",
                          })
                        }
                        title="Keluarkan dari kelas"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-500/30 px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-500/10"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        <span>Keluarkan</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(kickTarget)}
        title="Keluarkan Peserta?"
        message={
          kickTarget
            ? `Apakah kamu yakin ingin mengeluarkan ${kickTarget.studentName} dari kelas "${kickTarget.courseTitle}"?`
            : ""
        }
        confirmLabel="Ya, Keluarkan"
        loading={kicking}
        onClose={() => setKickTarget(null)}
        onConfirm={handleConfirmKick}
      />
    </div>
  );
}