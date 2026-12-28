// รายงานยอดขาย นับตามวันที่ได้รับเงิน (เวลาไทย)
import { fail } from '../../lib/errors.js';

const PAID = "o.paid_at IS NOT NULL AND o.status <> 'cancelled'";
const PAID_DAY = "(o.paid_at AT TIME ZONE 'Asia/Bangkok')::date";

function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) fail(400, 'วันที่ไม่ถูกต้อง', 'Invalid date');
  return value;
}

export function reportRoutes(router, db) {
  router.get('/sales', async (req, res) => {
    const range = [parseDay(req.query.from), parseDay(req.query.to)];
    const where = `${PAID} AND ${PAID_DAY} BETWEEN $1::date AND $2::date`;
    const days = await db.all(`SELECT to_char(d, 'YYYY-MM-DD') AS day,
        COALESCE(SUM(o.total),0)::int AS revenue, COUNT(o.id)::int AS orders
      FROM generate_series($1::date, LEAST($2::date, $1::date + 366), '1 day') d
      LEFT JOIN orders o ON ${PAID} AND ${PAID_DAY} = d::date
      GROUP BY d ORDER BY d`, range);
    const products = await db.all(`SELECT p.sku, i.name, SUM(i.qty)::int AS qty, SUM(i.qty * i.price)::int AS revenue
      FROM order_items i JOIN orders o ON o.id = i.order_id JOIN products p ON p.id = i.product_id
      WHERE ${where} GROUP BY p.sku, i.name ORDER BY revenue DESC`, range);
    const records = await db.all(`SELECT o.code, o.paid_at, o.payment, o.status, o.total FROM orders o
      WHERE ${where} ORDER BY o.paid_at`, range);
    res.json({ days, products, records });
  });
}
