// ตีความข้อความของลูกค้าด้วยโค้ด: พูดถึงสินค้าอะไร ขอจัดสเปคไหม ใช้ภาษาอะไร
import { CATEGORIES } from '../../shared/catalog.js';

const KEYWORDS = {
  notebook: ['โน้ตบุ๊ก', 'โน้ตบุ๊ค', 'โน๊ตบุ๊ก', 'โน๊ตบุ๊ค', 'โน็ตบุ๊ก', 'โน๊ตบุค', 'โน้ตบุค', 'แล็ปท็อป', 'แลปท็อป', 'แล็บท็อป', 'notebook', 'laptop'],
  cpu: ['ซีพียู', 'โปรเซสเซอร์', 'cpu', 'processor'],
  mainboard: ['เมนบอร์ด', 'มาเธอร์บอร์ด', 'mainboard', 'motherboard'],
  ram: ['แรม', 'ram', 'memory'],
  gpu: ['การ์ดจอ', 'gpu', 'graphics card', 'graphic card', 'video card'],
  storage: ['ฮาร์ดดิส', 'ssd', 'hdd', 'storage', 'hard disk', 'hard drive'],
  psu: ['พาวเวอร์', 'psu', 'power supply'],
  case: ['เคส', 'case', 'cases'],
  cooler: ['ระบายความร้อน', 'ซิงค์', 'พัดลม', 'cooler', 'cooling'],
  monitor: ['จอมอนิเตอร์', 'มอนิเตอร์', 'จอคอม', 'monitor', 'monitors'],
  gear: ['คีย์บอร์ด', 'เมาส์', 'อุปกรณ์เสริม', 'keyboard', 'mouse', 'accessories'],
};

// คำอังกฤษต้องตรงทั้งคำ (ram ต้องไม่ไปตรงกับ program)
const mentions = (text, word) => (/^[a-z ]+$/.test(word)
  ? new RegExp(`(^|[^a-z])${word}s?($|[^a-z])`).test(text)
  : text.includes(word));

// หมวดที่ผู้ดูแลเพิ่มเองใช้ชื่อหมวดเป็นคำค้น
const namesOf = (key) => [CATEGORIES[key].th, CATEGORIES[key].en].map((w) => w.toLowerCase());
// คำที่ผู้ดูแลแยกออกไปเป็นหมวดของตัวเองแล้ว (เช่น เมาส์) ให้ชี้ไปหมวดใหม่ ไม่ใช่หมวดพื้นฐานเดิม
const wordsFor = (key) => (KEYWORDS[key]
  ? KEYWORDS[key].filter((word) => !Object.keys(CATEGORIES).some((other) => other !== key && namesOf(other).includes(word)))
  : namesOf(key));

export const mentionedCategories = (text) => Object.keys(CATEGORIES)
  .filter((c) => wordsFor(c).some((w) => mentions(text.toLowerCase(), w)));

export const namedProducts = (text, products) => {
  const t = text.toLowerCase();
  return products.filter((p) => mentions(t, p.name.toLowerCase()) || t.includes(p.sku.toLowerCase()));
};

// ถามแค่รุ่นชิป เช่น "RTX 5060" หรือ "7800X3D" (5060 กับ 5060 Ti นับเป็นคนละรุ่น)
const CHIP = /(?:rtx|gtx|rx|arc)\s*[ab]?\d{3,4}(?:\s*(?:ti|xt|super))?(?![a-z0-9])|(?<![a-z0-9])\d{4,5}(?:x3d|xt|x|kf|k|f|g)(?![a-z0-9])/g;

export function chipProducts(text, products) {
  const chips = (text.toLowerCase().match(CHIP) ?? []).map((chip) => new RegExp(
    `(^|[^a-z0-9])${chip.replace(/\s+/g, '').replace(/^([a-z]+)/, '$1\\s*').replace(/(ti|xt|super)$/, '\\s*$1')}(?![a-z0-9])(?!\\s*(ti|xt|super)(?![a-z]))`, 'i'));
  return products.filter((p) => chips.some((chip) => chip.test(p.name)));
}

// สินค้าที่ถูกเอ่ยชื่อ/SKU/รุ่นชิปมาก่อน ถ้าไม่ระบุรุ่นชิปจึงรวมสินค้าในหมวดที่พูดถึง
export function matchProducts(text, products) {
  const chips = chipProducts(text, products);
  const cats = chips.length ? [] : mentionedCategories(text);
  return [...new Set([...namedProducts(text, products), ...chips, ...products.filter((p) => cats.includes(p.category))])];
}

// ลูกค้าขอจัดสเปคพร้อมงบหรือไม่ คืน { use, budget } หรือ null
export function buildRequest(text) {
  const t = text.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1');
  // โน้ตบุ๊กเป็นเครื่องสำเร็จ ไม่ใช่การจัดสเปคคอม
  if (mentionedCategories(t).includes('notebook')) return null;
  if (!/จัด|สเปค|สเปก|ประกอบคอม|งบ|build|budget|spec|setup/.test(t)) return null;
  const amounts = t.match(/(\d+(?:\.\d+)?)\s*(k|หมื่น|พัน)?/g)
    ?.map((s) => parseFloat(s) * (/หมื่น/.test(s) ? 10000 : /k|พัน/.test(s) ? 1000 : 1))
    .filter((n) => n >= 3000 && n <= 1_000_000);
  if (!amounts?.length) return null;
  let use = 'gaming';
  if (/ตัดต่อ|กราฟิก|video|edit|render|design/.test(t)) use = 'creator';
  else if (!/เกม|game|gaming/.test(t) && /เอกสาร|เรียน|ทำงาน|office|study|work/.test(t)) use = 'office';
  return { use, budget: Math.max(...amounts) };
}
