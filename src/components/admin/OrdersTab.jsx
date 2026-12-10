import {
  CreditCard,
  ExternalLink,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatRupiah } from "../../utils/billing";

export default function OrdersTab({ orders, onOrderUpdated, flash }) {
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const payload =
      newStatus === "paid"
        ? { status: "paid", paid_at: new Date().toISOString() }
        : { status: newStatus };

    const { error } = await supabase
      .from("orders")
      .update(payload)
      .eq("id", orderId);

    if (error) {
      alert("Gagal memperbarui transaksi: " + error.message);
      return;
    }

    await onOrderUpdated();
    flash(
      newStatus === "paid"
        ? "Pembayaran dikonfirmasi lunas & peserta otomatis terdaftar ke kelas."
        : "Transaksi ditolak."
    );
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-xs text-[var(--text-secondary)]">
        Belum ada transaksi kelas berbayar dari peserta.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((ord) => (
        <div
          key={ord.id}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:flex-row md:items-center"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                <CreditCard className="h-3.5 w-3.5" />
                <span>{ord.invoice_code}</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  ord.status === "paid"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : ord.status === "rejected"
                      ? "bg-red-500/15 text-red-700 dark:text-red-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {ord.status}
              </span>
            </div>

            <p className="text-sm font-bold">
              {ord.profiles?.full_name || "Peserta"} ·{" "}
              <span className="text-amber-700 dark:text-amber-400">
                {ord.courses?.title || "Kelas"}
              </span>
            </p>

            <p className="text-xs text-[var(--text-secondary)]">
              Total bayar:{" "}
              <strong className="text-[var(--text-primary)]">
                {formatRupiah(ord.final_amount)}
              </strong>{" "}
              (Harga awal {formatRupiah(ord.original_amount)}
              {ord.coupon_code
                ? ` · Kupon ${ord.coupon_code} -${formatRupiah(ord.discount_amount)}`
                : ""}
              )
            </p>

            {ord.payment_proof_url && (
              <a
                href={ord.payment_proof_url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 underline dark:text-sky-400"
              >
                <span>Lihat Bukti Transfer</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {ord.status === "pending" && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleUpdateOrderStatus(ord.id, "paid")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Konfirmasi Lunas</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateOrderStatus(ord.id, "rejected")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/35 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/10"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Tolak</span>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}