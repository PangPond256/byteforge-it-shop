// สิ่งที่ลูกค้าทำกับคำสั่งซื้อ: แนบสลิป ยืนยันรับของ แจ้งปัญหา (ต้องรู้เลขคำสั่งซื้อและเบอร์โทร)
import { fail } from '../lib/errors.js';
import { text } from '../lib/validate.js';
import { logEvent } from './events.js';
import { decodeImage } from './images.js';

export async function findOrder(db, body, client) {
  const order = await db.get(
    `SELECT * FROM orders WHERE code = $1 AND phone = $2${client ? ' FOR UPDATE' : ''}`,
    [String(body.code ?? '').trim().toUpperCase(), String(body.phone ?? '').trim()], client);
  if (!order) fail(404, 'ไม่พบคำสั่งซื้อ', 'Order not found');
  return order;
}

const notAllowed = () => fail(409, 'ทำรายการนี้ในสถานะปัจจุบันไม่ได้', 'Not possible in the current status');

const act = (db, body, allowed, change) => db.transaction(async (client) => {
  const order = await findOrder(db, body, client);
  if (order.payment !== 'transfer' || !allowed.includes(order.status)) notAllowed();
  await change(client, order);
});

// แจ้งผู้ดูแลว่าลูกค้าทำอะไรกับคำสั่งซื้อ
const tell = (client, order, kind, detail = '') => logEvent(client,
  { kind, actor: 'customer', ref: order.code, detail, customerId: order.customer_id, to: 'admin' });

export function submitSlip(db, body) {
  const { mime, data } = decodeImage(body.data);
  return act(db, body, ['pending'], async (client, order) => {
    await client.query(`INSERT INTO payment_slips (order_id, mime, data) VALUES ($1,$2,$3)
      ON CONFLICT (order_id) DO UPDATE SET mime = $2, data = $3, created_at = now()`, [order.id, mime, data]);
    await tell(client, order, 'slip');
  });
}

// ลูกค้าได้ของแล้ว: ปล่อยเงินที่พักไว้ นับเป็นยอดขายตอนนี้
export const confirmReceived = (db, body) => act(db, body, ['shipped', 'disputed'], async (client, order) => {
  await client.query("UPDATE orders SET status = 'completed', paid_at = COALESCE(paid_at, now()) WHERE id = $1", [order.id]);
  await tell(client, order, 'received');
});

export function reportProblem(db, body) {
  const problem = text(body.problem, ['รายละเอียดปัญหา', 'problem description'], 500);
  return act(db, body, ['shipped'], async (client, order) => {
    await client.query("UPDATE orders SET status = 'disputed', problem = $1 WHERE id = $2", [problem, order.id]);
    await tell(client, order, 'problem', problem);
  });
}
