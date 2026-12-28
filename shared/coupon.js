// คิดส่วนลดคูปอง ใช้ทั้งหน้าร้านและ backend
export function couponDiscount({ type, value, max_discount: cap }, subtotal) {
  if (type === 'baht') return Math.min(value, subtotal);
  const discount = Math.floor((subtotal * value) / 100);
  return cap > 0 ? Math.min(discount, cap) : discount;
}

export function couponLabel({ type, value, max_discount: cap, min_total: min }, lang = 'th') {
  const n = (x) => x.toLocaleString('en-US');
  const off = type === 'percent' ? `${value}%` : `฿${n(value)}`;
  if (lang === 'en') return `${off} off${cap ? ` (up to ฿${n(cap)})` : ''}${min ? ` from ฿${n(min)}` : ''}`;
  return `ลด ${off}${cap ? ` (สูงสุด ฿${n(cap)})` : ''}${min ? ` เมื่อซื้อครบ ฿${n(min)}` : ''}`;
}
