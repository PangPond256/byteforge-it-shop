// ตรวจข้อมูลที่รับจากผู้ใช้ label คือ [ชื่อไทย, ชื่ออังกฤษ]
import { fail } from './errors.js';

export function text(value, [th, en], max = 200) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s || s.length > max) fail(400, `กรุณากรอก${th}ให้ถูกต้อง`, `Please enter a valid ${en}`);
  return s;
}

export function integer(value, [th, en], min = 0, max = 10_000_000) {
  const n = Number(value);
  if (value === '' || value === null || !Number.isInteger(n) || n < min || n > max) {
    fail(400, `${th}ไม่ถูกต้อง`, `Invalid ${en}`);
  }
  return n;
}

export function phoneNumber(value) {
  const phone = text(value, ['เบอร์โทร', 'phone number'], 20);
  if (!/^0\d{8,9}$/.test(phone)) fail(400, 'เบอร์โทรต้องเป็นตัวเลข 9-10 หลัก ขึ้นต้นด้วย 0', 'Phone must be 9-10 digits starting with 0');
  return phone;
}

export const productId = (value) => integer(value, ['รหัสสินค้า', 'product id'], 1);
