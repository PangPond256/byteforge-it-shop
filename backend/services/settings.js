import { DEFAULT_SHIPPING } from '../../shared/shipping.js';
import { fail } from '../lib/errors.js';
import { integer, text } from '../lib/validate.js';

export async function shippingSettings(db, client) {
  const row = await db.get("SELECT value FROM settings WHERE key = 'shipping'", [], client);
  return { ...DEFAULT_SHIPPING, ...row?.value };
}

export async function saveShipping(db, body) {
  const value = {
    fee: integer(body.fee, ['ค่าจัดส่ง', 'shipping fee'], 0, 100_000),
    freeOver: integer(body.freeOver || 0, ['ยอดส่งฟรี', 'free shipping amount']),
    pickup: body.pickup === true,
    pickupAddress: String(body.pickupAddress ?? '').trim().slice(0, 500),
  };
  if (value.pickup && !value.pickupAddress) fail(400, 'กรุณากรอกที่อยู่จุดรับสินค้า', 'Enter the pickup address');
  await db.pool.query(`INSERT INTO settings VALUES ('shipping', $1)
    ON CONFLICT (key) DO UPDATE SET value = $1`, [value]);
  return value;
}

// ข้อมูลร้านที่พิมพ์บนใบเสร็จ
export async function shopInfo(db) {
  const row = await db.get("SELECT value FROM settings WHERE key = 'shop'");
  return { name: 'ByteForge', address: '', phone: '', taxId: '', ...row?.value };
}

export async function saveShopInfo(db, body) {
  const value = {
    name: text(body.name, ['ชื่อร้าน', 'shop name'], 100),
    address: String(body.address ?? '').trim().slice(0, 500),
    phone: String(body.phone ?? '').trim().slice(0, 30),
    taxId: String(body.taxId ?? '').trim(),
  };
  if (value.taxId && !/^\d{13}$/.test(value.taxId)) fail(400, 'เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก', 'The tax ID has 13 digits');
  await db.pool.query(`INSERT INTO settings VALUES ('shop', $1)
    ON CONFLICT (key) DO UPDATE SET value = $1`, [value]);
  return value;
}

// เตือน "ใกล้หมด" เมื่อสต็อกเหลือไม่เกินค่านี้ (0 = เตือนเฉพาะของหมด)
export const DEFAULT_STOCK_ALERT = 5;

export async function stockAlertLevel(db, client) {
  const row = await db.get("SELECT value FROM settings WHERE key = 'stock_alert'", [], client);
  return row?.value.level ?? DEFAULT_STOCK_ALERT;
}

export async function saveStockAlert(db, body) {
  const level = integer(body.level, ['เกณฑ์สต็อก', 'stock level'], 0, 100);
  await db.pool.query(`INSERT INTO settings VALUES ('stock_alert', $1)
    ON CONFLICT (key) DO UPDATE SET value = $1`, [{ level }]);
  return { level };
}
