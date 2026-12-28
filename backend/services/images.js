// รับรูปที่ส่งมาเป็น base64 ดูชนิดจากเนื้อไฟล์ ไม่เชื่อชื่อหรือชนิดที่ผู้ส่งบอก
import { fail } from '../lib/errors.js';

const MAX_BYTES = 3 * 1024 * 1024;

function imageType(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export function decodeImage(base64) {
  const data = Buffer.from(String(base64 ?? ''), 'base64');
  const mime = imageType(data);
  if (!mime || data.length > MAX_BYTES) fail(400, 'รับเฉพาะรูป JPG, PNG, WEBP ขนาดไม่เกิน 3MB', 'Only JPG, PNG or WEBP up to 3MB');
  return { mime, data };
}
