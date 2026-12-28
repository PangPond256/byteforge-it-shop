import { Link } from 'react-router-dom';

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// เปลี่ยนรหัส SKU ในคำตอบให้เป็นลิงก์ไปหน้าสินค้า เพื่อให้ตรวจข้อมูลจริงได้
export function linkify(value, products) {
  value = value.replace(/\*\*/g, ''); // โมเดลบางครั้งใส่ตัวหนาแบบ Markdown มา
  if (!products?.length) return value;
  const bySku = new Map(products.map((p) => [p.sku, p.id]));
  // SKU ยาวมาก่อน กันตัวสั้นตัดหน้า
  const skus = [...bySku.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  return value.split(new RegExp(`(${skus.join('|')})`)).map((part, i) =>
    (bySku.has(part) ? <Link key={i} to={`/product/${bySku.get(part)}`}>{part}</Link> : part));
}
