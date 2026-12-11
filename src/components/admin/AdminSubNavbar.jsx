import { Link } from "react-router-dom";
import {
  BookOpen,
  Users,
  CreditCard,
  Ticket,
  GraduationCap,
  ArrowUpRight,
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
      badge: counts.courses > 0 ? counts.courses : null,
      visible: true,
    },
    {
      id: "students",
      label: "Peserta Kelas",
      icon: Users,
      badge: counts.enrollments > 0 ? counts.enrollments : null,
      visible: true,
    },
    {
      id: "referrals",
      label: "Kode Referral",
      icon: Ticket,
      badge: counts.referrals > 0 ? counts.referrals : null,
      visible: isAdmin,
    },
    {
      id: "billing",
      label: "Penjualan & Kupon",
      icon: CreditCard,
      badge:
        (counts.orders || 0) + (counts.coupons || 0) > 0
          ? (counts.orders || 0) + (counts.coupons || 0)
          : null,
      alertBadge:
        pendingOrdersCount > 0 ? `${pendingOrdersCount} Pending` : null,
      visible: isAdmin,
    },
  ].filter((item) => item.visible);

  return (
    <nav
      aria-label="Navigasi Studio Admin"
      className="sticky top-16 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-5 py-2.5 sm:px-8">
        {/* 4 Menu Utama yang Ringkas */}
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

                {item.badge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white dark:bg-stone-950/15 dark:text-stone-950"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {item.alertBadge && (
                  <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.alertBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Shortcut ke Ruang Pengajar untuk Review Tugas & Diskusi */}
        <div className="flex shrink-0 items-center gap-3">
          <Link
            to="/ruang-pengajar"
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Review Tugas & Diskusi</span>
            {pendingSubsCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-stone-950">
                {pendingSubsCount}
              </span>
            )}
            <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
          </Link>
        </div>
      </div>
    </nav>
  );
}