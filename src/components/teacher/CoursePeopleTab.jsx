export default function CoursePeopleTab({ mentors, students }) {
  return (
    <div className="space-y-6">
      {/* Blok Pengajar */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
        <h3 className="border-b border-amber-500/40 pb-3 text-sm font-extrabold text-amber-600 dark:text-amber-400">
          Pengajar ({mentors.length})
        </h3>
        {mentors.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Belum ada pengajar yang ditetapkan.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-hairline)] dark:divide-white/10">
            {mentors.map((mentor) => (
              <li
                key={mentor.id}
                className="flex items-center justify-between py-3 text-xs"
              >
                <div>
                  <p className="font-bold">{mentor.full_name}</p>
                  {mentor.username && (
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      @{mentor.username}
                    </p>
                  )}
                </div>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                  {mentor.badge}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Blok Siswa */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 dark:border-[var(--border-hairline)] dark:bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between border-b border-amber-500/40 pb-3">
          <h3 className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
            Peserta Kelas ({students.length})
          </h3>
          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
            Progres Belajar
          </span>
        </div>

        {students.length === 0 ? (
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Belum ada peserta yang bergabung di kelas ini.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--border-hairline)] dark:divide-white/10">
            {students.map((st) => (
              <li
                key={st.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
              >
                <div>
                  <p className="font-bold">{st.full_name}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {st.username ? `@${st.username} · ` : ""}
                    Bergabung{" "}
                    {new Date(st.joinedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-28">
                    <div className="mb-1 flex justify-between text-[10px] text-[var(--text-secondary)]">
                      <span>
                        {st.doneCount}/{st.totalLessons} modul
                      </span>
                      <span className="font-bold">{st.percent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${st.percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}