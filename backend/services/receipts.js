// ใบเสร็จรับเงิน (ไม่ใช่ใบกำกับภาษี)
import { receiptReady } from '../../shared/catalog.js';
import { fail } from '../lib/errors.js';
import { shopInfo } from './settings.js';

export async function buildReceipt(db, order, { withAddress = false } = {}) {
  if (!receiptReady(order)) {
    fail(409, 'ออกใบเสร็จได้เมื่อร้านได้รับเงินแล้ว', 'A receipt is available once the shop has received the money');
  }
  // COALESCE ดึงเลขใหม่เฉพาะครั้งแรก เปิดพร้อมกันกี่ครั้งก็ได้เลขเดียว
  const { receipt_no: number } = await db.get(
    "UPDATE orders SET receipt_no = COALESCE(receipt_no, nextval('receipt_seq')) WHERE id = $1 RETURNING receipt_no", [order.id]);
  const items = await db.all('SELECT name, price, qty FROM order_items WHERE order_id = $1 ORDER BY id', [order.id]);
  // โอนเงิน = วันที่ร้านรับเงิน, เก็บปลายทาง = วันที่สำเร็จ
  const paidAt = (order.payment === 'transfer' ? order.held_at : null) ?? order.paid_at ?? order.created_at;
  const year = new Date(paidAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' }).slice(0, 4);
  return {
    number: `RC${year}-${String(number).padStart(6, '0')}`,
    paidAt,
    seller: await shopInfo(db),
    buyer: { name: order.customer, phone: order.phone, address: withAddress ? order.address : '' },
    code: order.code,
    payment: order.payment,
    items,
    discount: order.discount,
    coupon: order.coupon,
    shippingFee: order.shipping_fee,
    total: order.total,
  };
}
