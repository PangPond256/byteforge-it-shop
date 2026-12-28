// ค่าจัดส่ง ใช้ทั้งตอนแสดงในตะกร้าและตอนคิดเงินที่ backend
export const DEFAULT_SHIPPING = { fee: 0, freeOver: 0, pickup: false, pickupAddress: '' };

export function shippingFee(settings, method, subtotal) {
  if (method === 'pickup') return 0;
  const { fee, freeOver } = settings;
  return freeOver > 0 && subtotal >= freeOver ? 0 : fee;
}
