export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function getEffectiveCoursePrice(course) {
  if (!course?.is_paid) return 0;
  if (
    course.discount_price !== null &&
    course.discount_price !== undefined &&
    Number(course.discount_price) > 0 &&
    Number(course.discount_price) < Number(course.price)
  ) {
    return Number(course.discount_price);
  }
  return Number(course.price) || 0;
}

export function calculateCouponDiscount(coupon, basePrice, courseId) {
  if (!coupon || !coupon.is_active) {
    return { valid: false, message: "Kode kupon tidak ditemukan atau nonaktif." };
  }

  if (coupon.course_id && coupon.course_id !== courseId) {
    return { valid: false, message: "Kupon ini tidak berlaku untuk kelas ini." };
  }

  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, message: "Masa berlaku kupon sudah habis." };
  }

  if (
    coupon.max_uses !== null &&
    coupon.max_uses !== undefined &&
    Number(coupon.used_count) >= Number(coupon.max_uses)
  ) {
    return { valid: false, message: "Kuota pemakaian kupon sudah penuh." };
  }

  let discount = 0;
  if (coupon.discount_type === "percent") {
    discount = Math.round((basePrice * Number(coupon.discount_value)) / 100);
  } else {
    discount = Number(coupon.discount_value) || 0;
  }

  discount = Math.min(discount, basePrice);
  const finalPrice = Math.max(0, basePrice - discount);

  return {
    valid: true,
    discount,
    finalPrice,
    message:
      coupon.discount_type === "percent"
        ? `Diskon ${coupon.discount_value}% diterapkan`
        : `Potongan ${formatRupiah(discount)} diterapkan`,
  };
}