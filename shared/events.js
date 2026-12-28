// ข้อความของเหตุการณ์ ใช้ทั้งกระดิ่งแจ้งเตือนและหน้าบันทึกกิจกรรม
import { CLAIM_STATUS, STATUS } from './catalog.js';

export const EVENTS = {
  product_added: { icon: '➕', group: 'product', th: 'เพิ่มสินค้า', en: 'Product added' },
  product_updated: { icon: '✏️', group: 'product', th: 'แก้ไขสินค้า', en: 'Product edited' },
  product_deleted: { icon: '🗑️', group: 'product', th: 'ลบสินค้า', en: 'Product deleted' },
  image_added: { icon: '🖼️', group: 'product', th: 'เพิ่มรูปสินค้า', en: 'Photo added' },
  image_deleted: { icon: '🖼️', group: 'product', th: 'ลบรูปสินค้า', en: 'Photo deleted' },
  stock: { icon: '📦', group: 'product', th: 'ปรับสต็อก', en: 'Stock adjusted' },
  low_stock: { icon: '⚠️', group: 'product', th: 'สินค้าใกล้หมด', en: 'Low stock' },
  order_new: { icon: '🛒', group: 'order', th: 'คำสั่งซื้อใหม่', en: 'New order' },
  slip: { icon: '🧾', group: 'order', th: 'ลูกค้าแนบสลิป', en: 'Payment slip uploaded' },
  received: { icon: '✅', group: 'order', th: 'ลูกค้ายืนยันรับของ', en: 'Customer confirmed receipt' },
  problem: { icon: '❗', group: 'order', th: 'ลูกค้าแจ้งปัญหา', en: 'Problem reported' },
  order_status: { icon: '🚚', group: 'order', th: 'สถานะคำสั่งซื้อ', en: 'Order status' },
  claim_new: { icon: '🛠️', group: 'claim', th: 'แจ้งเคลมใหม่', en: 'New warranty claim' },
  claim_status: { icon: '🛠️', group: 'claim', th: 'ความคืบหน้าการเคลม', en: 'Claim update' },
};

// คืน { icon, title, text } ตามภาษา
export function describeEvent({ kind, ref, detail }, lang) {
  const type = EVENTS[kind] ?? { icon: '•', th: kind, en: kind };
  let text = detail;
  if (kind === 'order_status') text = STATUS[detail]?.[lang] ?? detail;
  if (kind === 'claim_status') {
    const [status, ...note] = detail.split('|');
    text = [CLAIM_STATUS[status]?.[lang] ?? status, note.join('|')].filter(Boolean).join(' · ');
  }
  return { icon: type.icon, title: `${type[lang]}${ref ? ` ${ref}` : ''}`, text };
}
