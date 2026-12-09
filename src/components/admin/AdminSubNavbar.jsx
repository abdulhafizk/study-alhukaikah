import {
  BookOpen,
  Users,
  Tag,
  CreditCard,
  FileCode2,
  Ticket,
} from "lucide-react";

export default function AdminSubNavbar({
  activeTab,
  setActiveTab,
  counts,
  pendingOrdersCount,
  pendingSubsCount,
  isAdmin = true,
}) {
  const adminNavItems = [
    {
      id: "curriculum",
      label: "Kurikulum & Kuis",
      icon: BookOpen,
      badge: counts.courses,
      visible: true,
    },
    {
      id: "students",
      label: "Peserta Kelas",
      icon: Users,
      badge: counts.enrollments,
      visible: true,
    },
    {
      id: "referrals",
      label: "Kode Referral",
      icon: Ticket,
      badge: counts.referrals || 0,
      visible: isAdmin,
    },
    {
      id: "coupons",
      label: "Kupon Diskon",
      icon: Tag,
      badge: counts.coupons,
      visible: isAdmin,
    },
    {
      id: "orders",
      label: "Transaksi",
      icon: CreditCard,
      badge: counts.orders,
      alertBadge: pendingOrdersCount > 0 ? `${pendingOrdersCount} Pending` : null,
      visible: isAdmin,
    },
    {
      id: "submissions",
      label: "Review Tugas",
      icon: FileCode2,
      badge: counts.submissions,
      alertBadge: pendingSubsCount > 0 ? `${pendingSubsCount} Baru` : null,
      visible: true,
    },
  ].filter((item) => item.visible);

  return (
    <nav
      aria-label="Navigasi Studio Admin"
      className="sticky top-16 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-5 py-2.5 sm:px-8">
        <div className="flex items-center gap-1.5">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isActive
                    ? "bg-stone-900 text-white dark:bg-amber-400 dark:text-stone-950"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white dark:bg-stone-950/15 dark:text-stone-950"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {item.badge}
                </span>
                {item.alertBadge && (
                  <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.alertBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400 lg:inline">
          {isAdmin ? "Admin Studio" : "Studio Pengajar"}
        </span>
      </div>
    </nav>
  );
}