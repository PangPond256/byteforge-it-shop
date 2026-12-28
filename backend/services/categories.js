// หมวดหมู่สินค้า: เพิ่ม แก้ชื่อ เปิด/ปิด และย้ายสินค้าเข้าหมวด
import crypto from 'node:crypto';
import { CATEGORIES, GROUPS, ICONS, setCategories } from '../../shared/catalog.js';
import { fail } from '../lib/errors.js';
import { productId, text } from '../lib/validate.js';
import { logEvent } from './events.js';

// สินค้าที่ลูกค้าเห็นและสั่งได้: เปิดขาย และหมวดเปิดอยู่ (ใช้กับตาราง products ชื่อ p)
export const SELLABLE = 'p.active AND EXISTS (SELECT 1 FROM categories c WHERE c.key = p.category AND c.active)';

const SQL = 'SELECT key, th, en, icon, active, grp AS "group" FROM categories ORDER BY sort, key';

// อัปเดตรายชื่อหมวดที่โค้ดทั้งระบบใช้ (ตรวจฟอร์มสินค้า, AI)
export async function loadCategories(db) {
  const rows = await db.all(SQL);
  setCategories(rows);
  return rows;
}

function fields(body) {
  const th = text(body.th, ['ชื่อหมวดภาษาไทย', 'Thai name'], 40);
  const en = String(body.en ?? '').trim().slice(0, 40) || th;
  const icon = ICONS.includes(body.icon) ? body.icon : 'gear';
  const group = Object.hasOwn(GROUPS, body.group) ? body.group : 'peripheral';
  return { th, en, icon, group };
}

async function checkName(db, client, { th, en }, key = '') {
  const same = await db.get('SELECT 1 FROM categories WHERE (lower(th) = lower($1) OR lower(en) = lower($2)) AND key <> $3',
    [th, en, key], client);
  if (same) fail(409, 'มีหมวดชื่อนี้แล้ว', 'A category with this name already exists');
}

async function find(db, key, client) {
  const row = await db.get('SELECT * FROM categories WHERE key = $1 FOR UPDATE', [key], client);
  if (!row) fail(404, 'ไม่พบหมวดหมู่', 'Category not found');
  return row;
}

const log = (client, th, detail) => logEvent(client, { kind: 'category', actor: 'admin', ref: th, detail });

export async function createCategory(db, body) {
  const value = fields(body);
  const key = `cat-${crypto.randomBytes(4).toString('hex')}`;
  await db.transaction(async (client) => {
    await checkName(db, client, value);
    await client.query(`INSERT INTO categories (key, th, en, icon, grp, sort)
      VALUES ($1,$2,$3,$4,$5,(SELECT COALESCE(MAX(sort), 0) + 1 FROM categories))`, [key, value.th, value.en, value.icon, value.group]);
    await log(client, value.th, 'created');
  });
  await loadCategories(db);
  return { key };
}

// ส่งมาเฉพาะ active = เปิด/ปิดหมวด ส่งชื่อมาด้วย = แก้ชื่อและไอคอน
export async function updateCategory(db, key, body) {
  await db.transaction(async (client) => {
    const old = await find(db, key, client);
    if (body.th !== undefined) {
      const value = fields(body);
      await checkName(db, client, value, key);
      await client.query('UPDATE categories SET th = $2, en = $3, icon = $4, grp = $5 WHERE key = $1',
        [key, value.th, value.en, value.icon, value.group]);
      await log(client, value.th, 'renamed');
    }
    if (typeof body.active === 'boolean' && body.active !== old.active) {
      await client.query('UPDATE categories SET active = $2 WHERE key = $1', [key, body.active]);
      await log(client, old.th, body.active ? 'on' : 'off');
    }
  });
  await loadCategories(db);
}

// ลบได้เฉพาะหมวดที่สร้างเองและไม่มีสินค้า หมวดพื้นฐานระบบจัดสเปคยังใช้อยู่ ให้ปิดแทน
export async function deleteCategory(db, key) {
  await db.transaction(async (client) => {
    const category = await find(db, key, client);
    if (category.builtin) fail(409, 'หมวดพื้นฐานลบไม่ได้ ให้ปิดหมวดแทน', 'Built-in categories cannot be deleted; close them instead');
    if (await db.get('SELECT 1 FROM products WHERE category = $1 LIMIT 1', [key], client)) {
      fail(409, 'หมวดนี้ยังมีสินค้า ย้ายสินค้าออกก่อน', 'Move the products out of this category first');
    }
    await client.query('DELETE FROM categories WHERE key = $1', [key]);
    await log(client, category.th, 'deleted');
  });
  await loadCategories(db);
}

export async function moveProducts(db, key, body) {
  if (!Object.hasOwn(CATEGORIES, key)) fail(404, 'ไม่พบหมวดหมู่', 'Category not found');
  if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 500) fail(400, 'ยังไม่ได้เลือกสินค้า', 'No products selected');
  const ids = body.ids.map(productId);
  return db.transaction(async (client) => {
    const r = await client.query('UPDATE products SET category = $1 WHERE id = ANY($2) AND category <> $1', [key, ids]);
    await log(client, CATEGORIES[key].th, `moved:${r.rowCount}`);
    return { updated: r.rowCount };
  });
}

export const listCategories = (db) => db.all(`SELECT c.key, c.th, c.en, c.icon, c.active, c.builtin, c.grp AS "group",
    COUNT(p.id)::int AS products,
    COUNT(p.id) FILTER (WHERE p.active)::int AS selling,
    COALESCE(SUM(p.stock), 0)::int AS stock,
    COUNT(p.id) FILTER (WHERE p.active AND p.stock = 0)::int AS sold_out
  FROM categories c LEFT JOIN products p ON p.category = c.key
  GROUP BY c.key ORDER BY c.sort, c.key`);
