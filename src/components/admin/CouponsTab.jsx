import { useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatRupiah } from "../../utils/billing";

export default function CouponsTab({
  courses,
  coupons,
  onRefreshCoupons,
  flash,
}) {
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [couponCourseId, setCouponCourseId] = useState("");
  const [couponExpiresAt, setCouponExpiresAt] = useState("");

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim() || !discountValue) return;

    const { error } = await supabase.from("coupons").insert({
      code: couponCode.trim().toUpperCase(),
      discount_type: discountType,
      discount_value: Number(discountValue),
      max_uses: maxUses ? Number(maxUses) : null,
      course_id: couponCourseId || null,
      expires_at: couponExpiresAt
        ? new Date(couponExpiresAt).toISOString()
        : null,
      is_active: true,
    });

    if (error) {
      alert("Gagal membuat kupon: " + error.message);
      return;
    }

    setCouponCode("");
    setDiscountValue("");
    setMaxUses("");
    setCouponCourseId("");
    setCouponExpiresAt("");
    await onRefreshCoupons();
    flash("Kode kupon baru berhasil dibuat.");
  };

  const handleToggleCoupon = async (coupon) => {
    const { error } = await supabase
      .from("coupons")
      .update({ is_active: !coupon.is_active })
      .eq("id", coupon.id);

    if (!error) {
      await onRefreshCoupons();
      flash(!coupon.is_active ? "Kupon diaktifkan." : "Kupon dinonaktifkan.");
    }
  };

  const handleDeleteCoupon = async (couponId) => {
    if (!confirm("Hapus kupon ini secara permanen?")) return;
    const { error } = await supabase.from("coupons").delete().eq("id", couponId);
    if (!error) {
      await onRefreshCoupons();
      flash("Kupon berhasil dihapus.");
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]">
          <Tag className="h-4 w-4 text-amber-700 dark:text-amber-400" />
          <h2>Buat Kode Kupon Baru</h2>
        </div>

        <form onSubmit={handleCreateCoupon} className="mt-4 space-y-3">
          <input
            type="text"
            required
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="Kode Kupon (mis. HEMAT50 / SANTRI100)"
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider focus:border-amber-600 focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
            >
              <option value="percent">Persentase (%)</option>
              <option value="fixed">Nominal (Rp)</option>
            </select>

            <input
              type="number"
              min={1}
              max={discountType === "percent" ? 100 : undefined}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={
                discountType === "percent"
                  ? "Diskon % (1-100)"
                  : "Potongan Rp"
              }
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>

          <select
            value={couponCourseId}
            onChange={(e) => setCouponCourseId(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
          >
            <option value="">Berlaku untuk Semua Kelas Berbayar</option>
            {courses
              .filter((c) => c.is_paid)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  Khusus: {c.title}
                </option>
              ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Kuota pakai (opsional)"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
            />
            <input
              type="date"
              value={couponExpiresAt}
              onChange={(e) => setCouponExpiresAt(e.target.value)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Simpan Kupon</span>
          </button>
        </form>
      </section>

      <section className="space-y-3 lg:col-span-7">
        {coupons.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)]">
            Belum ada kode kupon yang dibuat.
          </div>
        ) : (
          coupons.map((cp) => (
            <div
              key={cp.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                    {cp.code}
                  </span>
                  <span className="text-xs font-bold">
                    {cp.discount_type === "percent"
                      ? `Diskon ${cp.discount_value}%`
                      : `Potongan ${formatRupiah(cp.discount_value)}`}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      cp.is_active
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-stone-500/15 text-[var(--text-secondary)]"
                    }`}
                  >
                    {cp.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                  {cp.courses?.title
                    ? `Khusus kelas: ${cp.courses.title}`
                    : "Berlaku untuk semua kelas"}{" "}
                  · Terpakai: {cp.used_count}
                  {cp.max_uses ? ` / ${cp.max_uses}` : " (tanpa batas)"}
                  {cp.expires_at
                    ? ` · Exp: ${new Date(cp.expires_at).toLocaleDateString("id-ID")}`
                    : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(cp)}
                  className="cursor-pointer rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-semibold hover:border-amber-600"
                >
                  {cp.is_active ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(cp.id)}
                  className="cursor-pointer rounded-xl border border-red-500/30 p-1.5 text-red-600 hover:bg-red-500/10"
                  title="Hapus Kupon"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}