import { fail } from '../../lib/errors.js';
import { integer } from '../../lib/validate.js';
import { changeStatus, withItems } from '../../services/orders.js';
import { buildReceipt } from '../../services/receipts.js';

const orderId = (value) => integer(value, ['รหัสคำสั่งซื้อ', 'order id'], 1);

export function orderRoutes(router, db) {
  router.get('/orders', async (req, res) => {
    res.json(await withItems(db, await db.all('SELECT * FROM orders ORDER BY id DESC LIMIT 200')));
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
