import { fail } from '../../lib/errors.js';
import { integer } from '../../lib/validate.js';
import { changeStatus, withItems } from '../../services/orders.js';
import { buildReceipt } from '../../services/receipts.js';

const PAGE_SIZE = 20;

// เงื่อนไขของแต่ละแท็บในหน้าคำสั่งซื้อ (ข้อความคงที่ ไม่รับค่าจากผู้ใช้)
const FILTERS = {
  all: 'TRUE',
  slips: "o.status = 'pending' AND o.payment = 'transfer' AND EXISTS (SELECT 1 FROM payment_slips s WHERE s.order_id = o.id)",
  ship: "(o.status = 'paid' OR (o.status = 'pending' AND o.payment = 'cod'))",
  disputed: "o.status = 'disputed'",
  unpaid: "o.status = 'pending' AND o.payment = 'transfer' AND NOT EXISTS (SELECT 1 FROM payment_slips s WHERE s.order_id = o.id)",
  shipped: "o.status = 'shipped'",
  completed: "o.status = 'completed'",
  cancelled: "o.status = 'cancelled'",
};
const COUNTS = Object.entries(FILTERS).map(([key, where]) => `count(*) FILTER (WHERE ${where})::int AS "${key}"`).join(', ');

const orderId = (value) => integer(value, ['รหัสคำสั่งซื้อ', 'order id'], 1);

export function orderRoutes(router, db) {
  router.get('/orders', async (req, res) => {
    const where = Object.hasOwn(FILTERS, req.query.status) ? FILTERS[req.query.status] : FILTERS.all;
    const search = String(req.query.q ?? '').trim().slice(0, 100);
    const matching = `FROM orders o WHERE ${where}
      AND strpos(lower(concat_ws(' ', o.code, o.customer, o.phone, o.tracking)), lower($1)) > 0`;
    const { total } = await db.get(`SELECT count(*)::int AS total ${matching}`, [search]);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    // ขอเกินหน้าสุดท้าย (เช่น รายการย้ายแท็บไปแล้ว) ให้หน้าสุดท้ายแทน
    const page = Math.min(pages, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
    const rows = await db.all(`SELECT o.* ${matching} ORDER BY o.id DESC LIMIT $2 OFFSET $3`,
      [search, PAGE_SIZE, (page - 1) * PAGE_SIZE]);
    res.json({
      orders: await withItems(db, rows), total, page, pages,
      counts: await db.get(`SELECT ${COUNTS} FROM orders o`),
    });
  });

  router.post('/orders/:id/status', async (req, res) => {
    await changeStatus(db, orderId(req.params.id), req.body.status, req.body.tracking);
    res.json({ ok: true });
  });

  router.get('/orders/:id/receipt', async (req, res) => {
    const order = await db.get('SELECT * FROM orders WHERE id = $1', [orderId(req.params.id)]);
    if (!order) fail(404, 'ไม่พบคำสั่งซื้อ', 'Order not found');
    res.set('Cache-Control', 'no-store').json(await buildReceipt(db, order, { withAddress: true }));
  });

  router.get('/orders/:id/slip', async (req, res) => {
    const slip = await db.get('SELECT mime, data FROM payment_slips WHERE order_id = $1', [orderId(req.params.id)]);
    if (!slip) fail(404, 'ไม่พบสลิป', 'Slip not found');
    res.set('Cache-Control', 'no-store').type(slip.mime).send(slip.data);
  });
}
