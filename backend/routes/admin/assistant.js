// ข้อมูลให้ผู้ช่วยผู้ดูแล: โค้ดคำนวณยอดให้แล้ว และไม่ส่งข้อมูลส่วนตัวลูกค้า
import { listClaims } from '../../services/claims.js';
import { shippingSettings, stockAlertLevel } from '../../services/settings.js';
import { SELLABLE } from '../../services/categories.js';
import { RESERVED_SQL } from '../../services/stock.js';

export async function assistantData(db) {
  const salesSince = (days) => db.get(`SELECT COALESCE(SUM(total),0)::int AS revenue, COUNT(*)::int AS orders
    FROM orders WHERE status <> 'cancelled' AND (paid_at AT TIME ZONE 'Asia/Bangkok')::date
      > (now() AT TIME ZONE 'Asia/Bangkok')::date - $1::int`, [days]);
  const alertAt = await stockAlertLevel(db);
  return {
    stock_alert_level: alertAt,
    shipping_settings: await shippingSettings(db),
    open_claims: (await listClaims(db)).filter((c) => !['closed', 'rejected'].includes(c.status))
      .map(({ code, product, status, detail }) => ({ code, product, status, detail })),
    money_held_for_customers: (await db.get(`SELECT COALESCE(SUM(total),0)::int AS baht FROM orders
      WHERE held_at IS NOT NULL AND paid_at IS NULL AND status <> 'cancelled'`)).baht,
    sales_today: await salesSince(1),
    sales_last_7_days: await salesSince(7),
    sales_last_30_days: await salesSince(30),
    open_orders: await db.all(`SELECT code, status, payment, total FROM orders
      WHERE status IN ('pending','paid','shipped','disputed') ORDER BY id DESC LIMIT 30`),
    best_sellers_30_days: await db.all(`SELECT i.name, SUM(i.qty)::int AS qty FROM order_items i
      JOIN orders o ON o.id = i.order_id WHERE o.status <> 'cancelled' AND o.paid_at > now() - interval '30 days'
      GROUP BY i.name ORDER BY qty DESC LIMIT 10`),
    low_stock: await db.all(`SELECT sku, name, stock FROM products p WHERE ${SELLABLE} AND stock <= $1 ORDER BY stock`, [alertAt]),
    products: await db.all(`SELECT p.sku, p.name, p.category, p.price, p.sale_price, p.stock, p.warranty_months, ${RESERVED_SQL} AS reserved, p.active
      FROM products p ORDER BY p.sku`),
  };
}
