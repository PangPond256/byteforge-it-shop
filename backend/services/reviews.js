// รีวิวสินค้า: เขียนได้เฉพาะผู้ซื้อที่คำสั่งซื้อสำเร็จแล้ว สินค้าละครั้งต่อคำสั่งซื้อ
import { fail } from '../lib/errors.js';
import { integer } from '../lib/validate.js';
import { findOrder } from './escrow.js';
import { logEvent } from './events.js';

// แสดงชื่อแบบปิดบางส่วน เช่น "สม***"
const mask = (name) => `${Array.from(name.trim().split(/\s+/)[0] ?? '').slice(0, 2).join('')}***`;

export async function addReview(db, body) {
  const productId = integer(body.product, ['สินค้า', 'product'], 1);
  const rating = integer(body.rating, ['คะแนน', 'rating'], 1, 5);
  const comment = String(body.comment ?? '').trim().slice(0, 1000);
  await db.transaction(async (client) => {
    const order = await findOrder(db, body, client);
    if (order.status !== 'completed') fail(409, 'รีวิวได้เมื่อคำสั่งซื้อสำเร็จแล้ว', 'You can review once the order is completed');
    const item = await db.get('SELECT name FROM order_items WHERE order_id = $1 AND product_id = $2 LIMIT 1',
      [order.id, productId], client);
    if (!item) fail(404, 'ไม่พบสินค้าในคำสั่งซื้อนี้', 'This item is not in the order');
    const r = await client.query(`INSERT INTO reviews (product_id, order_id, name, rating, comment)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (order_id, product_id) DO NOTHING`,
      [productId, order.id, mask(order.customer), rating, comment]);
    if (!r.rowCount) fail(409, 'รีวิวสินค้านี้แล้ว', 'You already reviewed this item');
    await logEvent(client, { kind: 'review_new', actor: 'customer', ref: order.code, detail: `${item.name} · ${'★'.repeat(rating)}`, customerId: order.customer_id, to: 'admin' });
  });
}

export const productReviews = (db, productId) => db.all(`SELECT id, name, rating, comment, created_at
  FROM reviews WHERE product_id = $1 AND NOT hidden ORDER BY id DESC LIMIT 50`, [productId]);

export const listReviews = (db) => db.all(`SELECT r.id, r.product_id, p.name AS product, r.name, r.rating, r.comment,
    r.hidden, r.created_at, o.code
  FROM reviews r JOIN products p ON p.id = r.product_id JOIN orders o ON o.id = r.order_id ORDER BY r.id DESC LIMIT 200`);

export async function setReviewHidden(db, id, hidden) {
  await db.transaction(async (client) => {
    const review = await db.get(`UPDATE reviews SET hidden = $2 WHERE id = $1
      RETURNING product_id`, [id, hidden === true], client);
    if (!review) fail(404, 'ไม่พบรีวิว', 'Review not found');
    const p = await db.get('SELECT sku, name FROM products WHERE id = $1', [review.product_id], client);
    await logEvent(client, { kind: hidden === true ? 'review_hidden' : 'review_shown', actor: 'admin', ref: p.sku, detail: p.name });
  });
}
