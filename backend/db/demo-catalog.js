// สินค้าตัวอย่างเพิ่มเติม (รุ่นและราคาสมมติ) พร้อมรูปประกอบ รันด้วย npm run demo
// รันซ้ำได้: เพิ่มเฉพาะ SKU ที่ยังไม่มี และใส่รูปเฉพาะสินค้าที่ยังไม่มีรูป ไม่แก้ข้อมูลเดิม
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { config } from '../config.js';
import { createProduct } from '../services/products.js';
import { openDb } from './index.js';

const yes = ['การ์ดจอในตัว', 'มี'];
const no = ['การ์ดจอในตัว', 'ไม่มี'];

// หัวข้อสเปคไทย → อังกฤษ
const LABELS = {
  'คอร์/เธรด': 'Cores/threads', 'ความเร็วบูสต์': 'Boost clock', 'การ์ดจอในตัว': 'Built-in graphics', 'ขนาด': 'Size',
  'ช่องแรม': 'RAM slots', 'ช่อง M.2': 'M.2 slots', 'ความจุ': 'Capacity', 'บัส': 'Speed', 'หน่วยความจำ': 'Memory',
  'พอร์ต': 'Ports', 'อินเทอร์เฟซ': 'Interface', 'อ่านสูงสุด': 'Max read', 'ความเร็วรอบ': 'Spindle speed',
  'กำลังไฟ': 'Power', 'มาตรฐาน': 'Rating', 'รองรับบอร์ด': 'Board support', 'พัดลมที่ให้มา': 'Fans included',
  'ขนาดพัดลม': 'Fan size', 'ความสูง': 'Height', 'หม้อน้ำ': 'Radiator', 'ความละเอียด': 'Resolution',
  'รีเฟรชเรต': 'Refresh rate', 'พาเนล': 'Panel', 'เซนเซอร์': 'Sensor', 'ปุ่ม': 'Buttons', 'สวิตช์': 'Switches',
  'การเชื่อมต่อ': 'Connection', 'ไดรเวอร์เสียง': 'Audio drivers',
};
const VALUES = { 'มี': 'Yes', 'ไม่มี': 'No', 'สาย USB': 'Wired USB', 'ไร้สาย 2.4GHz / Bluetooth': '2.4GHz wireless / Bluetooth', 'สาย 3.5 mm': '3.5 mm cable', '3 ตัว ARGB': '3 ARGB', '1 ตัว': '1' };

// [sku, ชื่อ, หมวด, แบรนด์, ราคา, สต็อก, socket, ram_type, watts, ประกัน(เดือน), รายละเอียด, description, สเปค, ราคาโปร]
export const EXTRA = [
  ['CPU-004', 'Volt V9 12-Core', 'cpu', 'Volt', 15900, 6, 'V1', '', 120, 36, 'ซีพียู 12 คอร์ สำหรับสตรีมเกมและงานเรนเดอร์หนัก', '12-core CPU for game streaming and heavy rendering', [['คอร์/เธรด', '12/24'], ['ความเร็วบูสต์', '5.6 GHz'], yes], 14900],
  ['CPU-005', 'Ion i3 4-Core', 'cpu', 'Ion', 3290, 20, 'I2', '', 60, 36, 'ซีพียูราคาประหยัดสำหรับงานเอกสารและเรียนออนไลน์', 'Budget CPU for office work and online classes', [['คอร์/เธรด', '4/8'], ['ความเร็วบูสต์', '4.3 GHz'], yes]],
  ['MB-003', 'Forge X-V1 Pro DDR5', 'mainboard', 'Forge', 7990, 5, 'V1', 'DDR5', 60, 36, 'เมนบอร์ด ATX ภาคจ่ายไฟแน่น เหมาะกับซีพียูรุ่นสูง', 'ATX board with strong power delivery for high-end CPUs', [['ขนาด', 'ATX'], ['ช่องแรม', '4'], ['ช่อง M.2', '4']]],
  ['MB-004', 'Forge H-I2 DDR5', 'mainboard', 'Forge', 4590, 9, 'I2', 'DDR5', 50, 36, 'เมนบอร์ด socket I2 รองรับแรม DDR5 ในราคาคุ้ม', 'Good-value socket I2 board with DDR5 support', [['ขนาด', 'mATX'], ['ช่องแรม', '4'], ['ช่อง M.2', '2']]],
  ['RAM-003', 'Kite RGB 32GB DDR5-6400', 'ram', 'Kite', 4490, 18, '', 'DDR5', 12, 60, 'แรม 32GB มีไฟ RGB สำหรับเกมและงานตัดต่อ', '32GB RGB memory for gaming and editing', [['ความจุ', '32GB (16GB x2)'], ['บัส', '6400 MT/s']], 3990],
  ['RAM-004', 'Kite 8GB DDR4-3200', 'ram', 'Kite', 690, 40, '', 'DDR4', 6, 60, 'แรมแถวเดียวสำหรับอัปเกรดเครื่องเดิม', 'Single module for upgrading an older PC', [['ความจุ', '8GB'], ['บัส', '3200 MT/s']]],
  ['GPU-003', 'Nova 4070 12GB', 'gpu', 'Nova', 21900, 6, '', '', 200, 36, 'การ์ดจอสำหรับเล่นเกม 1440p ลื่นไหล', 'Graphics card for smooth 1440p gaming', [['หน่วยความจำ', '12GB GDDR6X'], ['พอร์ต', 'HDMI x1, DisplayPort x3']], 19900],
  ['GPU-004', 'Nova 3050 6GB', 'gpu', 'Nova', 6490, 11, '', '', 70, 36, 'การ์ดจอเริ่มต้น กินไฟน้อย เล่นเกมออนไลน์ได้', 'Entry-level, low-power card for online games', [['หน่วยความจำ', '6GB GDDR6'], ['พอร์ต', 'HDMI x1, DisplayPort x1']]],
  ['SSD-002', 'Flux NVMe 2TB', 'storage', 'Flux', 4290, 22, '', '', 9, 60, 'SSD ความจุมาก เก็บเกมได้หลายเกม', 'Large, fast SSD with room for many games', [['ความจุ', '2TB'], ['อินเทอร์เฟซ', 'NVMe PCIe 4.0'], ['อ่านสูงสุด', '7,000 MB/s']], 3890],
  ['SSD-003', 'Flux SATA SSD 512GB', 'storage', 'Flux', 1190, 35, '', '', 5, 36, 'SSD SATA อัปเกรดเครื่องเก่าให้เปิดไวขึ้น', 'SATA SSD to speed up an older PC', [['ความจุ', '512GB'], ['อินเทอร์เฟซ', 'SATA 6Gb/s'], ['อ่านสูงสุด', '550 MB/s']]],
  ['HDD-001', 'Flux Vault HDD 2TB', 'storage', 'Flux', 1890, 16, '', '', 8, 24, 'ฮาร์ดดิสก์สำหรับเก็บไฟล์งาน รูป และวิดีโอ', 'Hard disk for documents, photos and video', [['ความจุ', '2TB'], ['อินเทอร์เฟซ', 'SATA 6Gb/s'], ['ความเร็วรอบ', '7200 RPM']]],
  ['PSU-003', 'Core 650W Gold', 'psu', 'Core', 2590, 14, '', '', 650, 60, 'พาวเวอร์ซัพพลาย 650W ประสิทธิภาพสูง', 'Efficient 650W power supply', [['กำลังไฟ', '650W'], ['มาตรฐาน', '80+ Gold']]],
  ['CASE-002', 'Frame Glass ARGB', 'case', 'Frame', 2390, 8, '', '', 0, 12, 'เคสกระจกข้าง พร้อมพัดลม ARGB', 'Tempered-glass case with ARGB fans', [['รองรับบอร์ด', 'ATX / mATX'], ['พัดลมที่ให้มา', '3 ตัว ARGB']], 1990],
  ['CASE-003', 'Frame Mini mATX', 'case', 'Frame', 990, 19, '', '', 0, 12, 'เคสขนาดเล็ก ประหยัดพื้นที่โต๊ะทำงาน', 'Compact case that saves desk space', [['รองรับบอร์ด', 'mATX'], ['พัดลมที่ให้มา', '1 ตัว']]],
  ['COOL-002', 'Breeze 240 Liquid', 'cooler', 'Breeze', 3290, 7, '', '', 12, 36, 'ชุดน้ำปิดหม้อน้ำ 240 มม. สำหรับซีพียูรุ่นแรง', '240 mm all-in-one liquid cooler for fast CPUs', [['หม้อน้ำ', '240 mm'], ['ขนาดพัดลม', '120 mm x2']]],
  ['COOL-003', 'Breeze Dual Tower', 'cooler', 'Breeze', 1790, 12, '', '', 7, 36, 'ฮีตซิงก์คู่ ระบายความร้อนดีและเงียบ', 'Dual-tower heatsink, cool and quiet', [['ขนาดพัดลม', '120 mm x2'], ['ความสูง', '158 mm']]],
  ['MON-002', 'View 24" FHD 100Hz', 'monitor', 'View', 2990, 17, '', '', 0, 36, 'จอ 24 นิ้วสำหรับทำงานและเรียน', '24-inch monitor for work and study', [['ความละเอียด', '1920 x 1080'], ['รีเฟรชเรต', '100 Hz'], ['พาเนล', 'IPS']]],
  ['MON-003', 'View 32" 4K', 'monitor', 'View', 9990, 4, '', '', 0, 36, 'จอ 32 นิ้ว 4K สำหรับงานกราฟิกและดูหนัง', '32-inch 4K monitor for design work and films', [['ความละเอียด', '3840 x 2160'], ['รีเฟรชเรต', '60 Hz'], ['พาเนล', 'IPS']], 8990],
  ['GEAR-002', 'Tap Gaming Mouse', 'gear', 'Tap', 690, 30, '', '', 0, 12, 'เมาส์เล่นเกม น้ำหนักเบา จับถนัด', 'Light, comfortable gaming mouse', [['เซนเซอร์', '12,000 DPI'], ['ปุ่ม', '6'], ['การเชื่อมต่อ', 'สาย USB']]],
  ['GEAR-003', 'Tap Wireless Keyboard', 'gear', 'Tap', 1890, 13, '', '', 0, 12, 'คีย์บอร์ดไร้สาย พิมพ์เงียบ เหมาะกับโต๊ะทำงาน', 'Quiet wireless keyboard for the desk', [['สวิตช์', 'Silent Brown'], ['การเชื่อมต่อ', 'ไร้สาย 2.4GHz / Bluetooth']]],
  ['GEAR-004', 'Tap Gaming Headset', 'gear', 'Tap', 1590, 15, '', '', 0, 12, 'หูฟังครอบหูพร้อมไมค์ ได้ยินเสียงชัด', 'Over-ear headset with microphone', [['ไดรเวอร์เสียง', '50 mm'], ['การเชื่อมต่อ', 'สาย 3.5 mm']], 1290],
];

const FOLDER = new URL('./demo-images/', import.meta.url);

export async function addDemoCatalog(db) {
  const credits = JSON.parse(fs.readFileSync(new URL('credits.json', FOLDER), 'utf8'));
  let added = 0;
  for (const [sku, name, category, brand, price, stock, socket, ramType, watts, warranty, description, english, specs, sale] of EXTRA) {
    if (await db.get('SELECT 1 FROM products WHERE sku = $1', [sku])) continue;
    await createProduct(db, {
      sku, name, category, brand, price, stock, socket, ram_type: ramType, watts, warranty_months: warranty,
      sale_price: sale, description, description_en: english, specs,
      specs_en: specs.map(([k, v]) => [LABELS[k] ?? k, VALUES[v] ?? v]),
      igpu: specs.includes(yes),
    });
    added += 1;
  }

  // รูปประกอบ: credits.json จับคู่ SKU กับไฟล์และที่มา
  let pictured = 0;
  for (const [sku, { file, by, license, url }] of Object.entries(credits)) {
    const product = await db.get(
      `SELECT id FROM products p WHERE sku = $1 AND NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = p.id)`, [sku]);
    if (!product) continue;
    await db.pool.query(
      'INSERT INTO product_images (product_id, mime, data, credit, source) VALUES ($1,$2,$3,$4,$5)',
      [product.id, 'image/jpeg', fs.readFileSync(new URL(file, FOLDER)), `${by} · ${license}`, url]);
    pictured += 1;
  }
  return { added, pictured };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const db = await openDb(config);
  const { added, pictured } = await addDemoCatalog(db);
  console.log(`เพิ่มสินค้า ${added} รายการ ใส่รูป ${pictured} รายการ`);
  await db.pool.end();
}
