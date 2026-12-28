// ปรับสต็อกและประวัติ
import { fail } from '../../lib/errors.js';
import { integer, productId, text } from '../../lib/validate.js';
import { logEvent } from '../../services/events.js';
import { moveStock } from '../../services/stock.js';

export function stockRoutes(router, db) {
  router.post('/products/:id/stock', async (req, res) => {
    const id = productId(req.params.id);
    const change = integer(req.body.change, ['จำนวน', 'quantity'], -100000, 100000);
    if (!change) fail(400, 'จำนวนต้องไม่เป็น 0', 'Quantity must not be 0');
    const reason = text(req.body.reason, ['เหตุผล', 'reason']);
    await db.transaction(async (client) => {
      await moveStock(client, id, change, reason);
      const p = await db.get('SELECT sku, name FROM products WHERE id = $1', [id], client);
      await logEvent(client, { kind: 'stock', actor: 'admin', ref: p.sku, detail: `${change > 0 ? '+' : ''}${change} · ${p.name} · ${reason}` });
    });
    res.json({ ok: true });
  });

  router.get('/moves', async (req, res) => {
    res.json(await db.all(`SELECT m.*, p.sku, p.name FROM stock_moves m
      JOIN products p ON p.id = m.product_id ORDER BY m.id DESC LIMIT 100`));
  });

}
