// คูปองส่วนลด: ตรวจเงื่อนไข และจัดการโดยผู้ดูแล
import { couponDiscount } from '../../shared/coupon.js';
import { fail } from '../lib/errors.js';
import { integer } from '../lib/validate.js';
import { logEvent } from './events.js';

// จำนวนครั้งที่ใช้นับจากคำสั่งซื้อที่ไม่ถูกยกเลิก (ยกเลิกแล้วได้สิทธิ์คืน)
const SELECT = `SELECT c.code, c.type, c.value, c.min_total, c.max_discount, c.usage_limit, c.public, c.active,
    to_char(c.expires_on, 'YYYY-MM-DD') AS expires_on,
    COALESCE(c.expires_on < (now() AT TIME ZONE 'Asia/Bangkok')::date, FALSE) AS expired,
    (SELECT COUNT(*)::int FROM orders o WHERE o.coupon = c.code AND o.status <> 'cancelled') AS used
  FROM coupons c`;

const normalize = (code) => String(code ?? '').trim().toUpperCase();
const usedUp = (c) => c.usage_limit > 0 && c.used >= c.usage_limit;

export async function applyCoupon(db, code, subtotal, client) {
  const key = normalize(code);
  // ล็อกแถวคูปองตอนสั่งซื้อ กันใช้เกินจำนวนสิทธิ์เมื่อสั่งพร้อมกัน
  if (client) await client.query('SELECT 1 FROM coupons WHERE code = $1 FOR UPDATE', [key]);
  const c = await db.get(`${SELECT} WHERE c.code = $1`, [key], client);
  if (!c || !c.active) fail(404, 'ไม่พบคูปองนี้', 'Coupon not found');
  if (c.expired) fail(409, 'คูปองหมดอายุแล้ว', 'This coupon has expired');
  if (usedUp(c)) fail(409, 'คูปองถูกใช้ครบจำนวนแล้ว', 'This coupon has been fully used');
  if (subtotal < c.min_total) {
    const more = (c.min_total - subtotal).toLocaleString('en-US');
    fail(409, `ซื้อเพิ่มอีก ฿${more} จึงใช้คูปองนี้ได้`, `Add ฿${more} more to use this coupon`);
  }
  return { code: c.code, discount: couponDiscount(c, subtotal) };
}

// คูปองที่ประกาศให้ลูกค้าเห็น
export async function publicCoupons(db) {
  const all = await db.all(`${SELECT} WHERE c.active AND c.public ORDER BY c.min_total, c.code`);
  return all.filter((c) => !c.expired && !usedUp(c)).map(({ code, type, value, min_total, max_discount, expires_on }) =>
    ({ code, type, value, min_total, max_discount, expires_on }));
}

export const listCoupons = (db) => db.all(`${SELECT} ORDER BY c.created_at DESC`);

export async function createCoupon(db, body) {
  const code = normalize(body.code);
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) fail(400, 'รหัสคูปองใช้ A-Z 0-9 และ - ยาว 3-20 ตัว', 'Codes use A-Z, 0-9 and -, 3 to 20 characters');
  if (!['percent', 'baht'].includes(body.type)) fail(400, 'ชนิดส่วนลดไม่ถูกต้อง', 'Invalid discount type');
  const value = integer(body.value, ['ส่วนลด', 'discount'], 1, body.type === 'percent' ? 90 : 1_000_000);
  const expires = body.expires_on || null;
  if (expires && (!/^\d{4}-\d{2}-\d{2}$/.test(expires) || Number.isNaN(Date.parse(expires)))) fail(400, 'วันที่ไม่ถูกต้อง', 'Invalid date');
  const values = [code, body.type, value,
    integer(body.min_total || 0, ['ยอดขั้นต่ำ', 'minimum spend']),
    integer(body.max_discount || 0, ['ลดสูงสุด', 'maximum discount']),
    integer(body.usage_limit || 0, ['จำนวนสิทธิ์', 'usage limit']),
    expires, body.public !== false];
  await db.transaction(async (client) => {
    const r = await client.query(`INSERT INTO coupons (code,type,value,min_total,max_discount,usage_limit,expires_on,public)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (code) DO NOTHING`, values);
    if (!r.rowCount) fail(409, 'มีรหัสคูปองนี้แล้ว', 'This code already exists');
    await logEvent(client, { kind: 'coupon', actor: 'admin', ref: code, detail: 'created' });
  });
}

export async function setCouponActive(db, code, active) {
  await db.transaction(async (client) => {
    const r = await client.query('UPDATE coupons SET active = $2 WHERE code = $1', [code, active === true]);
    if (!r.rowCount) fail(404, 'ไม่พบคูปองนี้', 'Coupon not found');
    await logEvent(client, { kind: 'coupon', actor: 'admin', ref: code, detail: active === true ? 'on' : 'off' });
  });
}

// คูปองที่มีคำสั่งซื้อใช้แล้วลบไม่ได้ ให้ปิดแทน
export async function deleteCoupon(db, code) {
  await db.transaction(async (client) => {
    if (await db.get('SELECT 1 FROM orders WHERE coupon = $1 LIMIT 1', [code], client)) {
      fail(409, 'คูปองนี้ถูกใช้แล้ว ลบไม่ได้ ให้ปิดใช้งานแทน', 'This coupon has been used; turn it off instead');
    }
    const r = await client.query('DELETE FROM coupons WHERE code = $1', [code]);
    if (!r.rowCount) fail(404, 'ไม่พบคูปองนี้', 'Coupon not found');
    await logEvent(client, { kind: 'coupon', actor: 'admin', ref: code, detail: 'deleted' });
  });
}
