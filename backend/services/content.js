// ป้ายโปรเล็ก เซตคอมของร้าน และบทความ: ตรวจข้อมูล บันทึก และส่งรูป
import { BUILD_SLOTS } from '../../shared/pcBuilder.js';
import { fail } from '../lib/errors.js';
import { integer, text } from '../lib/validate.js';
import { decodeImage } from './images.js';

export const TILE_SQL = 'slot, title, title_en, label, label_en, link, image IS NOT NULL AS has_image, image_rev';
export const SET_SQL = 'id, name, name_en, note, note_en, parts';
export const ARTICLE_SQL = 'id, title, title_en, image IS NOT NULL AS has_image, image_rev, created_at';

const optional = (value, max) => String(value ?? '').trim().slice(0, max);
const slotNumber = (value) => integer(value, ['ช่องป้าย', 'tile slot'], 1, 3);

// table มาจากโค้ดเท่านั้น ไม่รับจากผู้ใช้
export async function sendImage(db, res, table, key, id, { activeOnly = false } = {}) {
  const row = await db.get(
    `SELECT mime, image FROM ${table} WHERE ${key} = $1 AND image IS NOT NULL ${activeOnly ? 'AND active' : ''}`, [id]);
  if (!row) fail(404, 'ไม่พบรูป', 'Image not found');
  // ลิงก์รูปมี ?v= ตามรุ่นของรูป จึงเก็บแคชได้
  res.set('Cache-Control', activeOnly || table === 'promo_tiles' ? 'public, max-age=86400' : 'no-store').type(row.mime).send(row.image);
}

export async function saveTile(db, slotValue, body) {
  const slot = slotNumber(slotValue);
  const link = optional(body.link, 200);
  if (!/^\/(?![/\\])/.test(link)) fail(400, 'ลิงก์ต้องขึ้นต้นด้วย /', 'The link must start with /');
  const image = body.image ? decodeImage(body.image) : null;
  // ไม่ส่งรูปมา = คงรูปเดิม ส่ง removeImage = เอารูปออก
  await db.pool.query(`INSERT INTO promo_tiles AS t (slot, title, title_en, label, label_en, link, image, mime)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT (slot) DO UPDATE SET title = $2, title_en = $3, label = $4, label_en = $5, link = $6,
      image = CASE WHEN $9 THEN NULL ELSE COALESCE($7, t.image) END,
      mime = CASE WHEN $9 THEN NULL ELSE COALESCE($8, t.mime) END,
      image_rev = t.image_rev + 1`,
  [slot, text(body.title, ['ข้อความหลัก', 'headline'], 80), optional(body.title_en, 80), optional(body.label, 40),
    optional(body.label_en, 40), link, image?.data ?? null, image?.mime ?? null, !image && body.removeImage === true]);
}

export async function resetTile(db, slot) {
  await db.pool.query('DELETE FROM promo_tiles WHERE slot = $1', [slotNumber(slot)]);
}

// { ช่อง: รหัสสินค้า } สินค้าต้องมีจริงและอยู่ตรงหมวดของช่อง
async function setParts(db, value) {
  const parts = {};
  for (const slot of BUILD_SLOTS) {
    if (!value?.[slot]) continue;
    const id = integer(value[slot], ['รหัสสินค้า', 'product id'], 1);
    const product = await db.get('SELECT category FROM products WHERE id = $1', [id]);
    if (product?.category !== slot) fail(400, 'ชิ้นส่วนไม่ตรงหมวด', 'A part does not match its slot');
    parts[slot] = id;
  }
  if (Object.keys(parts).length < 2) fail(400, 'เลือกชิ้นส่วนอย่างน้อย 2 ชิ้น', 'Choose at least 2 parts');
  return parts;
}

export async function saveSet(db, id, body) {
  const values = [text(body.name, ['ชื่อเซต', 'set name'], 80), optional(body.name_en, 80),
    optional(body.note, 200), optional(body.note_en, 200), await setParts(db, body.parts), body.active !== false];
  if (id === null) {
    await db.pool.query('INSERT INTO pc_sets (name, name_en, note, note_en, parts, active) VALUES ($1,$2,$3,$4,$5,$6)', values);
    return;
  }
  const { rowCount } = await db.pool.query(
    'UPDATE pc_sets SET name = $1, name_en = $2, note = $3, note_en = $4, parts = $5, active = $6 WHERE id = $7', [...values, id]);
  if (!rowCount) fail(404, 'ไม่พบเซต', 'Set not found');
}

export async function saveArticle(db, id, body) {
  const image = body.image ? decodeImage(body.image) : null;
  const values = [text(body.title, ['หัวข้อ', 'title'], 120), optional(body.title_en, 120),
    text(body.body, ['เนื้อหา', 'content'], 10_000), optional(body.body_en, 10_000), body.active !== false,
    image?.data ?? null, image?.mime ?? null];
  if (id === null) {
    await db.pool.query(
      'INSERT INTO articles (title, title_en, body, body_en, active, image, mime) VALUES ($1,$2,$3,$4,$5,$6,$7)', values);
    return;
  }
  const { rowCount } = await db.pool.query(`UPDATE articles SET title = $1, title_en = $2, body = $3, body_en = $4, active = $5,
    image = COALESCE($6, image), mime = COALESCE($7, mime), image_rev = image_rev + CASE WHEN $6::bytea IS NULL THEN 0 ELSE 1 END
    WHERE id = $8`, [...values, id]);
  if (!rowCount) fail(404, 'ไม่พบบทความ', 'Article not found');
}
