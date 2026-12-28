import crypto from 'node:crypto';
import { PAYMENTS, PAY_WITHIN_HOURS, nextStatuses } from '../../shared/catalog.js';
import { shippingFee } from '../../shared/shipping.js';
import { fail } from '../lib/errors.js';
import { integer, phoneNumber, productId, text } from '../lib/validate.js';
import { SELLABLE } from './categories.js';
import { itemsWithWarranty } from './claims.js';
import { applyCoupon } from './coupons.js';
import { logEvent } from './events.js';
import { unitPrice } from './products.js';
import { shippingSettings, stockAlertLevel } from './settings.js';
import { moveStock } from './stock.js';

export async function withItems(db, orders) {
  const ids = orders.map((o) => o.id);
  const items = await itemsWithWarranty(db, orders);
  const slips = await db.all('SELECT order_id FROM payment_slips WHERE order_id = ANY($1)', [ids]);
  const reviews = await db.all('SELECT order_id, product_id, rating FROM reviews WHERE order_id = ANY($1)', [ids]);
  return orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.order_id === o.id).map((i) => ({
      ...i, my_rating: reviews.find((r) => r.order_id === o.id && r.product_id === i.product_id)?.rating ?? null,
    })),
    has_slip: slips.some((s) => s.order_id === o.id),
  }));
}

// ข้อมูลคำสั่งซื้อที่ส่งให้ลูกค้าได้ (ไม่มีชื่อ/ที่อยู่)
export const publicOrder = ({ code, status, payment, total, created_at, problem, has_slip, items,
  shipping_method, shipping_fee, tracking, coupon, discount }) =>
  ({ coupon, discount, code, status, payment, total, created_at, problem, has_slip, items, shipping_method, shipping_fee, tracking });

function parseOrder(body) {
  const customer = text(body.customer, ['ชื่อ', 'name'], 100);
  const phone = phoneNumber(body.phone);
  const shipping = body.shipping === 'pickup' ? 'pickup' : 'delivery';
  const address = shipping === 'pickup' ? '' : text(body.address, ['ที่อยู่', 'address'], 500);
  if (!PAYMENTS[body.payment]) fail(400, 'กรุณาเลือกวิธีชำระเงิน', 'Please choose a payment method');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 50) fail(400, 'ตะกร้าว่าง', 'The cart is empty');

  const wanted = new Map(); // id -> จำนวน (รวมรายการซ้ำ)
  for (const item of body.items) {
    const id = productId(item?.id);
    wanted.set(id, (wanted.get(id) || 0) + integer(item.qty, ['จำนวน', 'quantity'], 1, 99));
  }
  return { customer, phone, address, shipping, payment: body.payment, wanted, coupon: String(body.coupon ?? '').trim() };
}

export async function createOrder(db, body, customerId = null) {
  const { customer, phone, address, shipping, payment, wanted, coupon } = parseOrder(body);

  return db.transaction(async (client) => {
    const lines = [];
    // ล็อกแถวตามลำดับ id กันขายเกินสต็อกและกัน deadlock
    for (const [id, qty] of [...wanted].sort((a, b) => a[0] - b[0])) {
      const p = await db.get(`SELECT * FROM products p WHERE id = $1 AND ${SELLABLE} FOR UPDATE`, [id], client);
      if (!p) fail(404, 'ไม่พบสินค้า', 'Product not found');
      if (p.stock < qty) fail(409, `"${p.name}" เหลือ ${p.stock} ชิ้น`, `Only ${p.stock} left of "${p.name}"`);
      lines.push({ ...p, qty, price: unitPrice(p) });
    }
    // ราคาคิดจากฐานข้อมูลเท่านั้น ไม่เชื่อราคาจากเบราว์เซอร์
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
    const settings = await shippingSettings(db, client);
    if (shipping === 'pickup' && !settings.pickup) fail(400, 'ร้านยังไม่เปิดให้รับสินค้าที่ร้าน', 'Store pickup is not available');
    const fee = shippingFee(settings, shipping, subtotal);
    // ค่าส่งฟรีคิดจากยอดสินค้าก่อนหักคูปอง
    const applied = coupon ? await applyCoupon(db, coupon, subtotal, client) : { code: '', discount: 0 };
    const total = subtotal - applied.discount + fee;
    const code = 'BF' + crypto.randomBytes(5).toString('hex').toUpperCase();
    const order = await db.get(
      `INSERT INTO orders (code,customer,phone,address,payment,total,customer_id,shipping_method,shipping_fee,coupon,discount)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [code, customer, phone, address, payment, total, customerId, shipping, fee, applied.code, applied.discount], client);
    const alertAt = await stockAlertLevel(db, client);
    for (const l of lines) {
      await client.query(
        'INSERT INTO order_items (order_id,product_id,name,price,qty,warranty_months) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, l.id, l.name, l.price, l.qty, l.warranty_months || null]);
      await moveStock(client, l.id, -l.qty, `ขาย ${code}`);
      // เตือนตอนสต็อกลงมาถึงเกณฑ์ใกล้หมด และอีกครั้งตอนหมด
      const left = l.stock - l.qty;
      if (left === 0) {
        await logEvent(client, { kind: 'sold_out', actor: 'system', ref: l.sku, detail: l.name, to: 'admin' });
      } else if (l.stock > alertAt && left <= alertAt) {
        await logEvent(client, { kind: 'low_stock', actor: 'system', ref: l.sku, detail: `${l.name} · ${left}`, to: 'admin' });
      }
    }
    await logEvent(client, { kind: 'order_new', actor: 'customer', ref: code, detail: `${customer} · ฿${total.toLocaleString('en-US')}`, customerId, to: 'admin' });
    return { code, total };
  });
}

const returnStock = async (db, client, order) => {
  const items = await db.all('SELECT * FROM order_items WHERE order_id = $1 ORDER BY product_id', [order.id], client);
  for (const item of items) {
    await moveStock(client, item.product_id, item.qty, `ยกเลิก ${order.code}`);
  }
};

// โอนเงินแต่ไม่แนบสลิปภายในกำหนด: ยกเลิกให้เอง สต็อกจะได้ไม่ถูกจองค้าง คืนจำนวนคำสั่งซื้อที่ยกเลิก
export async function expireUnpaid(db) {
  const overdue = await db.all(
    `SELECT id FROM orders WHERE status = 'pending' AND payment = 'transfer'
       AND created_at < now() - make_interval(hours => $1) ORDER BY id`, [PAY_WITHIN_HOURS]);
  let cancelled = 0;
  for (const { id } of overdue) {
    await db.transaction(async (client) => {
      const order = await db.get('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id], client);
      // ตรวจสลิปหลังล็อกแถวแล้ว กันลูกค้าแนบสลิปเข้ามาพร้อมกัน
      const slip = await db.get('SELECT 1 FROM payment_slips WHERE order_id = $1', [id], client);
      if (order.status !== 'pending' || slip) return;
      await returnStock(db, client, order);
      await client.query("UPDATE orders SET status = 'cancelled' WHERE id = $1", [id]);
      await logEvent(client, { kind: 'order_expired', actor: 'system', ref: order.code, detail: order.customer, to: 'admin' });
      if (order.customer_id) {
        await logEvent(client, { kind: 'order_status', actor: 'system', ref: order.code, detail: 'cancelled', customerId: order.customer_id, to: 'customer' });
      }
      cancelled += 1;
    });
  }
  return cancelled;
}

// เปลี่ยนสถานะโดยผู้ดูแล
export async function changeStatus(db, id, status, tracking = '') {
  await db.transaction(async (client) => {
    const order = await db.get('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id], client);
    if (!order) fail(404, 'ไม่พบคำสั่งซื้อ', 'Order not found');
    if (!nextStatuses(order).includes(status)) fail(409, 'เปลี่ยนสถานะนี้ไม่ได้', 'This status change is not allowed');
    // คืนเงินกรณีมีปัญหา: ของยังอยู่กับลูกค้า ให้ปรับสต็อกเองเมื่อได้ของคืน
    if (status === 'cancelled' && order.status !== 'disputed') await returnStock(db, client, order);
    // โอนเงิน: ได้รับเงินแล้วพักไว้ (held_at) นับเป็นยอดขาย (paid_at) เมื่อสำเร็จเท่านั้น
    await client.query(
      `UPDATE orders SET status = $1,
         held_at    = CASE WHEN $1 = 'paid' THEN now() ELSE held_at END,
         shipped_at = CASE WHEN $1 = 'shipped' THEN now() ELSE shipped_at END,
         paid_at    = CASE WHEN $1 = 'completed' THEN COALESCE(paid_at, now()) ELSE paid_at END,
         tracking   = CASE WHEN $1 = 'shipped' THEN $3 ELSE tracking END
       WHERE id = $2`,
      [status, id, String(tracking).trim().slice(0, 100)]);
    await logEvent(client, { kind: 'order_status', actor: 'admin', ref: order.code, detail: status, customerId: order.customer_id, to: 'customer' });
  });
}
