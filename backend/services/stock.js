import { fail } from '../lib/errors.js';

// จำนวนที่สั่งแล้วแต่ยังไม่ออกจากคลัง ใช้ในคิวรีที่ตั้งชื่อตาราง products ว่า p
export const RESERVED_SQL = `(SELECT COALESCE(SUM(i.qty),0)::int FROM order_items i JOIN orders o ON o.id = i.order_id
  WHERE i.product_id = p.id AND o.status IN ('pending','paid'))`;

// ทางเดียวที่ใช้เปลี่ยนสต็อก: บันทึกประวัติทุกครั้ง ต้องเรียกภายใน transaction
export async function moveStock(client, productId, change, reason) {
  const r = await client.query(
    'UPDATE products SET stock = stock + $1 WHERE id = $2 AND stock + $1 >= 0', [change, productId]);
  if (!r.rowCount) fail(409, 'สต็อกไม่พอ', 'Not enough stock');
  await client.query('INSERT INTO stock_moves (product_id, change, reason) VALUES ($1,$2,$3)',
    [productId, change, reason]);
}
