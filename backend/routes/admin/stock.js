// ปรับสต็อก ประวัติ และการตรวจนับเทียบคลัง
import { fail } from '../../lib/errors.js';
import { integer, productId, text } from '../../lib/validate.js';
import { logEvent } from '../../services/events.js';
import { RESERVED_SQL, moveStock } from '../../services/stock.js';

async function applyCount(db, items) {
  await db.transaction(async (client) => {
    for (const item of [...items].sort((a, b) => a?.id - b?.id)) {
      const id = productId(item?.id);
      const counted = integer(item.counted, ['จำนวนที่นับได้', 'counted quantity']);
      const p = await db.get('SELECT sku FROM products WHERE id = $1 FOR UPDATE', [id], client);
      if (!p) fail(404, 'ไม่พบสินค้า', 'Product not found');
      const { expected } = await db.get(
        `SELECT p.stock + ${RESERVED_SQL} AS expected FROM products p WHERE p.id = $1`, [id], client);
      // กันกดซ้ำหรือข้อมูลเปลี่ยนหลังเปรียบเทียบ
      if (expected !== item.expected) fail(409, `${p.sku}: สต็อกเปลี่ยนไปแล้ว กรุณาเปรียบเทียบใหม่`, `${p.sku}: stock has changed, please compare again`);
      if (counted !== expected) {
        await moveStock(client, id, counted - expected, 'ปรับตามผลนับคลัง');
        await logEvent(client, { kind: 'stock', actor: 'admin', ref: p.sku, detail: `${counted - expected > 0 ? '+' : ''}${counted - expected} · ปรับตามผลนับคลัง` });
      }
    }
  });
}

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

  // จำนวนที่คลังควรนับได้ = พร้อมขาย + จองรอส่ง
  router.get('/stock-sheet', async (req, res) => {
    res.json(await db.all(`SELECT p.id, p.sku, p.name, p.category, p.stock, ${RESERVED_SQL} AS reserved
      FROM products p ORDER BY p.category, p.sku`));
  });

  router.post('/stock-count', async (req, res) => {
    const { items } = req.body;
    if (!Array.isArray(items) || !items.length || items.length > 2000) fail(400, 'ไม่มีรายการนับ', 'Nothing to count');
    await applyCount(db, items);
    res.json({ ok: true });
  });
}
