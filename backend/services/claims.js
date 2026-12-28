// ประกันสินค้าและการแจ้งเคลม
import { CLAIM_DONE, CLAIM_STATUS } from '../../shared/catalog.js';
import { fail } from '../lib/errors.js';
import { integer, text } from '../lib/validate.js';
import { findOrder } from './escrow.js';
import { logEvent } from './events.js';
import { decodeImage } from './images.js';

const MAX_PHOTOS = 3;

function claimPhotos(value = []) {
  if (!Array.isArray(value) || value.length > MAX_PHOTOS) {
    fail(400, `แนบรูปได้ไม่เกิน ${MAX_PHOTOS} รูป`, `Attach at most ${MAX_PHOTOS} photos`);
  }
  return value.map(decodeImage);
}

// ประกันเริ่มนับวันจัดส่ง และใช้ได้เมื่อคำสั่งซื้อสำเร็จแล้ว
export function warrantyUntil(order, months) {
  if (order.status !== 'completed' || !months) return null;
  const until = new Date(order.shipped_at ?? order.paid_at ?? order.created_at);
  const day = until.getDate();
  until.setMonth(until.getMonth() + months);
  if (until.getDate() !== day) until.setDate(0); // เช่น 31 ม.ค. + 1 เดือน = สิ้นเดือน ก.พ.
  return until;
}

// รายการสินค้าในคำสั่งซื้อ พร้อมประกันและการเคลมล่าสุด
export async function itemsWithWarranty(db, orders, client) {
  const ids = orders.map((o) => o.id);
  const items = await db.all(`SELECT i.id, i.order_id, i.product_id, i.name, i.price, i.qty,
      COALESCE(i.warranty_months, p.warranty_months) AS warranty_months
    FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = ANY($1) ORDER BY i.id`, [ids], client);
  const claims = await db.all(`SELECT DISTINCT ON (order_item_id) order_item_id, status, note, detail, created_at
    FROM claims WHERE order_item_id = ANY($1) ORDER BY order_item_id, id DESC`, [items.map((i) => i.id)], client);
  return items.map((item) => ({
    ...item,
    warranty_until: warrantyUntil(orders.find((o) => o.id === item.order_id), item.warranty_months),
    claim: claims.find((c) => c.order_item_id === item.id) ?? null,
  }));
}

// ลูกค้าแจ้งเคลม ต้องรู้เลขคำสั่งซื้อและเบอร์โทร
export async function fileClaim(db, body) {
  const detail = text(body.detail, ['อาการเสีย', 'fault description'], 500);
  const itemId = integer(body.item, ['รายการสินค้า', 'item'], 1);
  const photos = claimPhotos(body.photos);
  await db.transaction(async (client) => {
    const order = await findOrder(db, body, client);
    const item = (await itemsWithWarranty(db, [order], client)).find((i) => i.id === itemId);
    if (!item) fail(404, 'ไม่พบสินค้าในคำสั่งซื้อนี้', 'This item is not in the order');
    if (!item.warranty_until || item.warranty_until < new Date()) {
      fail(409, 'สินค้านี้ไม่อยู่ในระยะประกัน', 'This item is not under warranty');
    }
    if (item.claim && !CLAIM_DONE.includes(item.claim.status)) {
      fail(409, 'รายการนี้มีเรื่องเคลมที่กำลังดำเนินการอยู่', 'A claim for this item is already open');
    }
    const claim = await db.get('INSERT INTO claims (order_item_id, detail) VALUES ($1,$2) RETURNING id',
      [itemId, detail], client);
    for (const { mime, data } of photos) {
      await client.query('INSERT INTO claim_photos (claim_id, mime, data) VALUES ($1,$2,$3)', [claim.id, mime, data]);
    }
    await logEvent(client, { kind: 'claim_new', actor: 'customer', ref: order.code, detail: `${item.name} · ${detail}`, customerId: order.customer_id, to: 'admin' });
  });
}

export const listClaims = (db) => db.all(`SELECT c.*, i.name AS product, o.code, o.customer, o.phone,
    ARRAY(SELECT ph.id FROM claim_photos ph WHERE ph.claim_id = c.id ORDER BY ph.id) AS photos
  FROM claims c JOIN order_items i ON i.id = c.order_item_id JOIN orders o ON o.id = i.order_id
  ORDER BY (c.status IN ('closed','rejected')), c.id DESC LIMIT 200`);

export async function updateClaim(db, id, body) {
  if (!Object.hasOwn(CLAIM_STATUS, body.status)) fail(400, 'สถานะไม่ถูกต้อง', 'Invalid status');
  const note = String(body.note ?? '').trim().slice(0, 500);
  await db.transaction(async (client) => {
    const r = await client.query(`UPDATE claims SET status = $1, note = $2, updated_at = now()
      WHERE id = $3 AND status NOT IN ('closed','rejected')`, [body.status, note, id]);
    if (!r.rowCount) fail(409, 'ไม่พบเรื่องเคลมที่ยังเปิดอยู่', 'No open claim with this number');
    const order = await db.get(`SELECT o.code, o.customer_id FROM claims c
      JOIN order_items i ON i.id = c.order_item_id JOIN orders o ON o.id = i.order_id WHERE c.id = $1`, [id], client);
    await logEvent(client, { kind: 'claim_status', actor: 'admin', ref: order.code, detail: note ? `${body.status}|${note}` : body.status, customerId: order.customer_id, to: 'customer' });
  });
}
