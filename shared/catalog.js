// ค่าคงที่ที่ใช้ร่วมกันทั้ง frontend และ backend (รองรับ th / en)
export const CATEGORIES = {
  notebook: { th: 'โน้ตบุ๊ก', en: 'Notebook' },
  cpu: { th: 'ซีพียู', en: 'CPU' },
  mainboard: { th: 'เมนบอร์ด', en: 'Motherboard' },
  ram: { th: 'แรม', en: 'RAM' },
  gpu: { th: 'การ์ดจอ', en: 'Graphics card' },
  storage: { th: 'SSD / ฮาร์ดดิสก์', en: 'SSD / Hard disk' },
  psu: { th: 'พาวเวอร์ซัพพลาย', en: 'Power supply' },
  case: { th: 'เคส', en: 'Case' },
  cooler: { th: 'ชุดระบายความร้อน', en: 'CPU cooler' },
  monitor: { th: 'จอมอนิเตอร์', en: 'Monitor' },
  gear: { th: 'อุปกรณ์เสริม', en: 'Accessories' },
};

// หมวดพื้นฐานที่ระบบจัดสเปคใช้ ผู้ดูแลเพิ่มหมวดเองได้ที่หลังบ้าน (เก็บในฐานข้อมูล)
// กลุ่มในเมนูหมวดสินค้า
export const GROUPS = {
  parts: { th: 'ชิ้นส่วนคอม', en: 'PC parts' },
  ready: { th: 'คอมพร้อมใช้และจอ', en: 'Laptops & monitors' },
  peripheral: { th: 'อุปกรณ์ต่อพ่วง', en: 'Peripherals' },
  office: { th: 'เน็ตเวิร์กและสำนักงาน', en: 'Network & office' },
};
export const builtinGroup = (key) => ({ notebook: 'ready', monitor: 'ready', gear: 'peripheral' }[key] ?? 'parts');

export const BUILTIN_CATEGORIES = Object.entries(CATEGORIES).map(([key, name]) => ({ key, ...name }));
// ไอคอนที่เลือกได้ตอนสร้างหมวด: ของหมวดพื้นฐาน บวกไอคอนสำหรับหมวดที่ร้านอาจเพิ่ม
export const ICONS = [...BUILTIN_CATEGORIES.map((c) => c.key),
  'keyboard', 'mouse', 'headset', 'speaker', 'network', 'printer', 'ups', 'chair', 'camera', 'tablet', 'cable', 'software'];

// แทนรายชื่อหมวดด้วยของจากฐานข้อมูล แก้ในออบเจกต์เดิมเพื่อให้ทุกไฟล์ที่ import ไว้เห็นพร้อมกัน
export function setCategories(rows) {
  for (const key of Object.keys(CATEGORIES)) delete CATEGORIES[key];
  for (const { key, th, en, icon, active, group } of rows) CATEGORIES[key] = { th, en, icon, active, group };
}

// เฉพาะหมวดที่เปิดอยู่ สำหรับหน้าร้าน
export const openCategories = () => Object.entries(CATEGORIES).filter(([, c]) => c.active !== false);

// หมวดที่เปิดอยู่แยกตามกลุ่ม ข้ามกลุ่มที่ว่าง
export const groupedCategories = () => Object.entries(GROUPS)
  .map(([id, name]) => ({
    id, ...name,
    entries: openCategories().filter(([key, c]) => (GROUPS[c.group] ? c.group : builtinGroup(key)) === id),
  }))
  .filter((group) => group.entries.length);

export const STATUS = {
  pending: { th: 'รอชำระเงิน', en: 'Awaiting payment' },
  paid: { th: 'ชำระแล้ว', en: 'Paid' },
  shipped: { th: 'จัดส่งแล้ว', en: 'Shipped' },
  completed: { th: 'สำเร็จ', en: 'Completed' },
  disputed: { th: 'แจ้งปัญหา (พักเงินอยู่)', en: 'Problem reported (money on hold)' },
  cancelled: { th: 'ยกเลิก', en: 'Cancelled' },
};

// โอนเงินแล้วต้องแนบสลิปภายในกี่ชั่วโมง ไม่เช่นนั้นระบบยกเลิกให้และคืนสต็อก
export const PAY_WITHIN_HOURS = 48;

export const PAYMENTS = {
  transfer: { th: 'โอนเงิน (ร้านพักเงินไว้จนยืนยันรับของ)', en: 'Bank transfer (held until you confirm receipt)' },
  cod: { th: 'เก็บเงินปลายทาง / ชำระตอนรับของ', en: 'Pay on delivery or pickup' },
};

// ลูกค้าไม่กดยืนยันรับของภายในกี่วัน ร้านจึงปล่อยเงินที่พักไว้เองได้
export const RELEASE_AFTER_DAYS = 7;

// สถานะถัดไปที่ผู้ดูแลเปลี่ยนได้ (เก็บเงินปลายทาง: ส่งก่อน ได้เงินเมื่อสำเร็จ)
export function nextStatuses({ status, payment, shipped_at: shippedAt }) {
  if (payment === 'cod') {
    return { pending: ['shipped', 'cancelled'], paid: ['shipped', 'cancelled'], shipped: ['completed', 'cancelled'] }[status] || [];
  }
  const waited = !shippedAt || Date.now() - new Date(shippedAt).getTime() >= RELEASE_AFTER_DAYS * 86400_000;
  return {
    pending: ['paid', 'cancelled'],
    paid: ['shipped', 'cancelled'],
    shipped: waited ? ['completed'] : [],
    disputed: ['completed', 'cancelled'], // ปล่อยเงินให้ร้าน หรือคืนเงินลูกค้า
  }[status] || [];
}

// ออกใบเสร็จได้เมื่อร้านได้รับเงินแล้วและไม่มีเรื่องคืนเงินค้างอยู่
export const receiptReady = ({ status, payment }) =>
  status === 'completed' || (payment === 'transfer' && (status === 'paid' || status === 'shipped'));

// ชื่อสถานะของคำสั่งซื้อ (รับที่ร้าน: "จัดส่งแล้ว" หมายถึงพร้อมให้มารับ)
export function statusName({ status, shipping_method: method }) {
  return status === 'shipped' && method === 'pickup' ? { th: 'พร้อมรับที่ร้าน', en: 'Ready for pickup' } : STATUS[status];
}

export const CLAIM_STATUS = {
  received: { th: 'รับเรื่องแล้ว', en: 'Received' },
  checking: { th: 'กำลังตรวจสอบ', en: 'Being checked' },
  repairing: { th: 'กำลังซ่อม / ส่งเคลม', en: 'In repair' },
  ready: { th: 'เสร็จแล้ว รอรับคืน', en: 'Ready to return' },
  closed: { th: 'ปิดงานแล้ว', en: 'Closed' },
  rejected: { th: 'ไม่อยู่ในเงื่อนไขประกัน', en: 'Not covered' },
};
export const CLAIM_DONE = ['closed', 'rejected'];
