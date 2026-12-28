// ตัวกรองตามสเปก: ดึงจากสเปคที่ผู้ดูแลกรอกไว้ แล้วจัดค่าให้เป็นกลุ่มที่เทียบกันได้
const spec = (p, label) => p.specs?.find(([name]) => name === label)?.[1] ?? '';
const first = (text, pattern) => (text.match(pattern) ?? [])[0]?.replace(/\s+/g, '') ?? '';
const capacity = (text) => first(text, /\d+\s?[GT]B/);
const raw = (label) => (p) => spec(p, label);

function connection(p) {
  const text = spec(p, 'การเชื่อมต่อ');
  const wireless = /ไร้สาย|Wi-?Fi|Bluetooth|2\.4/i.test(text);
  const wired = /สาย|USB|3\.5|LAN/i.test(text.replace(/ไร้สาย/g, ''));
  return [wired && 'มีสาย', wireless && 'ไร้สาย'].filter(Boolean);
}

function graphics(p) {
  const text = spec(p, 'การ์ดจอ');
  if (!text) return '';
  return (text.match(/RTX\s?\d{4}(\s?Ti)?|RX\s?\d{4}(\s?XT)?/) ?? [])[0] ?? 'ออนบอร์ด';
}

// id ใช้ใน URL, get คืนค่าเดียวหรือหลายค่า
export const FACETS = [
  { id: 'type', th: 'ชนิด', en: 'Type', get: (p) => spec(p, 'ชนิด').replace(/^(ชุดน้ำปิด|ทาวเวอร์เดี่ยว|ทาวเวอร์คู่).*/, '$1') },
  { id: 'socket', th: 'ซ็อกเก็ต', en: 'Socket', get: (p) => p.socket },
  { id: 'chipset', th: 'ชิปเซ็ต', en: 'Chipset', get: raw('ชิปเซ็ต') },
  { id: 'memory', th: 'ชนิดแรม', en: 'Memory type', get: (p) => p.ram_type },
  { id: 'cores', th: 'จำนวนคอร์', en: 'Cores', get: (p) => spec(p, 'คอร์/เธรด').split('/')[0] },
  { id: 'igpu', th: 'การ์ดจอในตัว', en: 'Built-in graphics', get: raw('การ์ดจอในตัว') },
  { id: 'chip', th: 'ชิปกราฟิก', en: 'Graphics chip', get: raw('ชิปกราฟิก') },
  { id: 'vram', th: 'หน่วยความจำการ์ดจอ', en: 'Video memory', get: (p) => capacity(spec(p, 'หน่วยความจำ')) },
  { id: 'graphics', th: 'การ์ดจอ', en: 'Graphics', get: graphics },
  { id: 'ram', th: 'แรม', en: 'RAM', get: (p) => capacity(spec(p, 'แรม')) },
  { id: 'capacity', th: 'ความจุ', en: 'Capacity', get: (p) => capacity(spec(p, 'ความจุ') || spec(p, 'ที่เก็บข้อมูล')) },
  { id: 'speed', th: 'บัส', en: 'Speed', get: raw('บัส') },
  { id: 'interface', th: 'อินเทอร์เฟซ', en: 'Interface', get: raw('อินเทอร์เฟซ') },
  { id: 'power', th: 'กำลังไฟ', en: 'Power', get: (p) => spec(p, 'กำลังไฟ').split('/')[0].replace(/\s+/g, '') },
  { id: 'rating', th: 'มาตรฐาน', en: 'Standard', get: raw('มาตรฐาน') },
  { id: 'board', th: 'รองรับบอร์ด', en: 'Board support', get: (p) => spec(p, 'รองรับบอร์ด').split('/').map((v) => v.trim()) },
  { id: 'size', th: 'ขนาด', en: 'Size', get: raw('ขนาด') },
  { id: 'resolution', th: 'ความละเอียด', en: 'Resolution', get: raw('ความละเอียด') },
  { id: 'refresh', th: 'รีเฟรชเรต', en: 'Refresh rate', get: raw('รีเฟรชเรต') },
  { id: 'panel', th: 'พาเนล', en: 'Panel', get: raw('พาเนล') },
  { id: 'connection', th: 'การเชื่อมต่อ', en: 'Connection', get: connection },
];

const ENGLISH = {
  มี: 'Yes', ไม่มี: 'No', มีสาย: 'Wired', ไร้สาย: 'Wireless', ออนบอร์ด: 'Integrated',
  ชุดน้ำปิด: 'Liquid cooler', ทาวเวอร์เดี่ยว: 'Single tower', ทาวเวอร์คู่: 'Dual tower',
  เราเตอร์: 'Router', สวิตช์: 'Switch', 'อิงก์แท็งก์': 'Ink tank', 'เลเซอร์ขาวดำ': 'Mono laser',
};
export const facetLabel = (value, lang) => (lang === 'th' ? value : ENGLISH[value] ?? value.replace(/ นิ้ว$/, '"'));

export const valuesOf = (facet, product) => [facet.get(product)].flat().filter(Boolean);

// ตัวกรองที่ควรแสดง: มีค่าให้เลือกอย่างน้อยสองแบบในสินค้าชุดนั้น (หรือกำลังเลือกอยู่)
export function facetsFor(products, chosen = {}) {
  return FACETS.map((facet) => {
    const counts = new Map();
    for (const p of products) for (const v of valuesOf(facet, p)) counts.set(v, (counts.get(v) || 0) + 1);
    for (const v of chosen[facet.id] ?? []) if (!counts.has(v)) counts.set(v, 0);
    const options = [...counts].sort(([a], [b]) => a.localeCompare(b, 'th', { numeric: true }));
    return { ...facet, options };
  }).filter((f) => f.options.length > 1 || chosen[f.id]);
}

// ในหัวข้อเดียวกันเลือกหลายค่า = อย่างใดอย่างหนึ่ง ต่างหัวข้อ = ต้องตรงทุกหัวข้อ
export const matchesSpecs = (product, chosen) => Object.entries(chosen).every(([id, wanted]) => {
  const facet = FACETS.find((f) => f.id === id);
  return !facet || valuesOf(facet, product).some((v) => wanted.includes(v));
});
