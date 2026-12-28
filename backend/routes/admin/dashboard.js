import { SELLABLE } from '../../services/categories.js';
import { stockAlertLevel } from '../../services/settings.js';

export function dashboardRoutes(router, db) {
  router.get('/summary', async (req, res) => {
    const counts = await db.get(`SELECT
      (SELECT COALESCE(SUM(total),0) FROM orders WHERE paid_at IS NOT NULL AND status <> 'cancelled')::int AS sales,
      (SELECT COUNT(*) FROM orders WHERE status = 'pending')::int AS pending,
      (SELECT COUNT(*) FROM orders o WHERE status = 'pending' AND payment = 'transfer'
        AND EXISTS (SELECT 1 FROM payment_slips s WHERE s.order_id = o.id))::int AS slips,
      (SELECT COUNT(*) FROM orders WHERE status = 'paid' OR (status = 'pending' AND payment = 'cod'))::int AS "toShip",
      (SELECT COALESCE(SUM(total),0) FROM orders WHERE held_at IS NOT NULL AND paid_at IS NULL
        AND status <> 'cancelled')::int AS held,
      (SELECT COUNT(*) FROM orders WHERE status = 'disputed')::int AS disputed,
      (SELECT COUNT(*) FROM claims WHERE status NOT IN ('closed','rejected'))::int AS claims,
      (SELECT COUNT(*) FROM customers WHERE reset_requested_at IS NOT NULL)::int AS resets,
      (SELECT COUNT(*) FROM products WHERE active)::int AS products`);
    const alertAt = await stockAlertLevel(db);
    const lowStock = await db.all(
      `SELECT sku, name, stock FROM products p WHERE ${SELLABLE} AND stock <= $1 ORDER BY stock, sku`, [alertAt]);
    // ตรวจอัตโนมัติ: สต็อกต้องเท่ากับผลรวมประวัติการเคลื่อนไหว
    const mismatches = await db.all(`SELECT p.sku, p.name, p.stock, COALESCE(SUM(m.change),0)::int AS ledger
      FROM products p LEFT JOIN stock_moves m ON m.product_id = p.id
      GROUP BY p.id HAVING p.stock <> COALESCE(SUM(m.change),0)`);
    res.json({ ...counts, alertAt, lowStock, mismatches });
  });
}
