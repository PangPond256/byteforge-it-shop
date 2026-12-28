import { CATEGORIES } from '../../shared/catalog.js';
import { fail } from '../lib/errors.js';
import { integer, text } from '../lib/validate.js';
import { logEvent } from './events.js';
import { decodeImage } from './images.js';
import { moveStock } from './stock.js';

const MAX_IMAGES = 6;

// ราคาที่ขายจริง และรูปแบบสินค้าที่ส่งให้หน้าร้าน/AI (price = ราคาขาย, list_price = ราคาปกติ)
export const unitPrice = (p) => p.sale_price ?? p.price;
export const toShopProduct = ({ sale_price, ...p }) =>
  (sale_price == null ? p : { ...p, price: sale_price, list_price: p.price });

// สินค้าพร้อมรหัสรูป
export const PRODUCTS_SQL = `SELECT p.*, ARRAY(SELECT i.id FROM product_images i WHERE i.product_id = p.id ORDER BY i.id) AS images,
  (SELECT json_object_agg(i.id, json_build_object('by', i.credit, 'url', i.source))
    FROM product_images i WHERE i.product_id = p.id AND i.source <> '') AS credits,
  (SELECT round(avg(r.rating), 1)::float FROM reviews r WHERE r.product_id = p.id AND NOT r.hidden) AS rating,
  (SELECT COUNT(*)::int FROM reviews r WHERE r.product_id = p.id AND NOT r.hidden) AS reviews
  FROM products p`;

function specList(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 40) fail(400, 'สเปคไม่ถูกต้อง (ไม่เกิน 40 หัวข้อ)', 'Invalid specs (40 rows at most)');
  return value.map((row) => [text(row?.[0], ['หัวข้อสเปค', 'spec name'], 60), text(row?.[1], ['ค่าสเปค', 'spec value'], 200)]);
}

const trimmed = (value, max) => String(value ?? '').trim().slice(0, max);

// ตรวจข้อมูลจากฟอร์ม คืน { ชื่อคอลัมน์: ค่า }
function parseProduct(body) {
  if (!Object.hasOwn(CATEGORIES, body.category)) fail(400, 'หมวดหมู่ไม่ถูกต้อง', 'Invalid category');
  const price = integer(body.price, ['ราคา', 'price']);
  const onSale = body.sale_price !== undefined && body.sale_price !== null && body.sale_price !== '';
  const salePrice = onSale ? integer(body.sale_price, ['ราคาโปรโมชัน', 'sale price']) : null;
  if (onSale && salePrice >= price) fail(400, 'ราคาโปรโมชันต้องต่ำกว่าราคาปกติ', 'The sale price must be below the normal price');
  return {
    sku: text(body.sku, ['รหัส SKU', 'SKU'], 40),
    name: text(body.name, ['ชื่อสินค้า', 'product name']),
    category: body.category,
    brand: trimmed(body.brand, 60),
    price,
    sale_price: salePrice,
    socket: trimmed(body.socket, 20),
    ram_type: trimmed(body.ram_type, 20),
    watts: integer(body.watts || 0, ['กำลังไฟ', 'wattage'], 0, 5000),
    active: body.active !== false,
    description: trimmed(body.description, 3000),
    specs: JSON.stringify(specList(body.specs)),
    igpu: body.igpu === true,
    warranty_months: integer(body.warranty_months || 0, ['ระยะประกัน (เดือน)', 'warranty (months)'], 0, 120),
    description_en: trimmed(body.description_en, 3000),
    specs_en: JSON.stringify(specList(body.specs_en)),
  };
}

async function saving(db, fn) {
  try {
    return await db.transaction(fn);
  } catch (e) {
    if (e.code === '23505') fail(409, 'SKU นี้มีอยู่แล้ว', 'This SKU already exists');
    throw e;
  }
}

export function createProduct(db, body) {
  return saving(db, async (client) => {
    const stock = integer(body.stock || 0, ['สต็อก', 'stock']);
    const fields = parseProduct(body);
    const columns = Object.keys(fields);
    const { id } = await db.get(
      `INSERT INTO products (${columns}) VALUES (${columns.map((_, i) => `$${i + 1}`)}) RETURNING id`,
      Object.values(fields), client);
    if (stock) await moveStock(client, id, stock, 'สต็อกเริ่มต้น');
    await logEvent(client, { kind: 'product_added', actor: 'admin', ref: fields.sku, detail: `${fields.name} · ${stock}` });
    return { id };
  });
}

// สต็อกแก้ผ่านฟอร์มนี้ไม่ได้ ต้องปรับผ่าน moveStock เพื่อให้มีประวัติ
export function updateProduct(db, id, body) {
  return saving(db, async (client) => {
    const fields = parseProduct(body);
    const columns = Object.keys(fields);
    const old = await db.get('SELECT price, sale_price, active FROM products WHERE id = $1 FOR UPDATE', [id], client);
    if (!old) fail(404, 'ไม่พบสินค้า', 'Product not found');
    await client.query(
      `UPDATE products SET ${columns.map((c, i) => `${c}=$${i + 1}`)} WHERE id=$${columns.length + 1}`,
      [...Object.values(fields), id]);
    // บันทึกว่าราคาหรือการเปิดขายเปลี่ยนอย่างไร
    const changes = [
      old.price !== fields.price && `฿${old.price} → ฿${fields.price}`,
      old.sale_price !== fields.sale_price && `โปรโมชัน ${old.sale_price ?? '-'} → ${fields.sale_price ?? '-'}`,
      old.active !== fields.active && (fields.active ? 'เปิดขาย' : 'ปิดการขาย'),
    ].filter(Boolean);
    await logEvent(client, { kind: 'product_updated', actor: 'admin', ref: fields.sku, detail: [fields.name, ...changes].join(' · ') });
  });
}

async function logImage(db, client, productId, kind) {
  const p = await db.get('SELECT sku, name FROM products WHERE id = $1', [productId], client);
  await logEvent(client, { kind, actor: 'admin', ref: p.sku, detail: p.name });
}

export async function removeImage(db, id) {
  await db.transaction(async (client) => {
    const image = await db.get('DELETE FROM product_images WHERE id = $1 RETURNING product_id', [id], client);
    if (image) await logImage(db, client, image.product_id, 'image_deleted');
  });
}

export async function setProductActive(db, id, active) {
  await db.transaction(async (client) => {
    const p = await db.get('SELECT sku, name, active FROM products WHERE id = $1 FOR UPDATE', [id], client);
    if (!p) fail(404, 'ไม่พบสินค้า', 'Product not found');
    if (p.active === active) return;
    await client.query('UPDATE products SET active = $2 WHERE id = $1', [id, active]);
    await logEvent(client, { kind: 'product_updated', actor: 'admin', ref: p.sku, detail: `${p.name} · ${active ? 'เปิดขาย' : 'ปิดการขาย'}` });
  });
}

// ลบได้เฉพาะสินค้าที่ไม่เคยถูกสั่ง ไม่อย่างนั้นคำสั่งซื้อ ประกัน และยอดขายเก่าจะเสีย
export async function deleteProduct(db, id) {
  await db.transaction(async (client) => {
    const p = await db.get('SELECT sku, name, stock FROM products WHERE id = $1 FOR UPDATE', [id], client);
    if (!p) fail(404, 'ไม่พบสินค้า', 'Product not found');
    if (await db.get('SELECT 1 FROM order_items WHERE product_id = $1 LIMIT 1', [id], client)) {
      fail(409, 'สินค้านี้มีในคำสั่งซื้อแล้ว ลบไม่ได้ ให้ปิดการขายแทน', 'This product is in an order and cannot be deleted; hide it instead');
    }
    await client.query('DELETE FROM product_images WHERE product_id = $1', [id]);
    await client.query('DELETE FROM stock_moves WHERE product_id = $1', [id]);
    await client.query('DELETE FROM products WHERE id = $1', [id]);
    await logEvent(client, { kind: 'product_deleted', actor: 'admin', ref: p.sku, detail: `${p.name} · ${p.stock}` });
  });
}

export async function addImage(db, productId, base64) {
  const { mime, data } = decodeImage(base64);
  await db.transaction(async (client) => {
    if (!(await db.get('SELECT id FROM products WHERE id = $1 FOR UPDATE', [productId], client))) {
      fail(404, 'ไม่พบสินค้า', 'Product not found');
    }
    const { n } = await db.get('SELECT COUNT(*)::int AS n FROM product_images WHERE product_id = $1', [productId], client);
    if (n >= MAX_IMAGES) fail(409, 'ใส่ได้ไม่เกิน 6 รูปต่อสินค้า', 'At most 6 images per product');
    await client.query('INSERT INTO product_images (product_id, mime, data) VALUES ($1,$2,$3)', [productId, mime, data]);
    await logImage(db, client, productId, 'image_added');
  });
}

// โปรโมชันร้าน: ลดราคาทั้งหมวดหรือทั้งร้านเป็น % (0 = ยกเลิกส่วนลด) ราคาลดปัดลงเป็นหลักสิบ
export async function setBulkSale(db, body) {
  const category = body.category === 'all' ? null : body.category;
  if (category !== null && !Object.hasOwn(CATEGORIES, category)) fail(400, 'หมวดหมู่ไม่ถูกต้อง', 'Invalid category');
  const percent = integer(body.percent, ['เปอร์เซ็นต์ส่วนลด', 'discount percent'], 0, 90);
  return db.transaction(async (client) => {
    const r = await client.query(percent
      ? `UPDATE products SET sale_price = (price * (100 - $2::int) / 1000) * 10
          WHERE ($1::text IS NULL OR category = $1) AND (price * (100 - $2::int) / 1000) * 10 BETWEEN 1 AND price - 1`
      : 'UPDATE products SET sale_price = NULL WHERE ($1::text IS NULL OR category = $1) AND sale_price IS NOT NULL',
    percent ? [category, percent] : [category]);
    await logEvent(client, { kind: 'sale', actor: 'admin', ref: category ?? 'all', detail: `${percent ? `-${percent}%` : 'off'} · ${r.rowCount}` });
    return { updated: r.rowCount };
  });
}
