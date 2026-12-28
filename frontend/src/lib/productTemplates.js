// ตัวช่วยของฟอร์มสินค้า: หัวข้อสเปคแนะนำ ช่องที่แต่ละหมวดต้องใช้ และรหัส SKU อัตโนมัติ

// [หัวข้อไทย, หัวข้ออังกฤษ, ตัวอย่างค่า]
export const SPEC_TEMPLATES = {
  notebook: [['ซีพียู', 'Processor', 'Core i5-13420H'], ['การ์ดจอ', 'Graphics', 'GeForce RTX 4050 6GB'], ['แรม', 'Memory', '16GB DDR5'], ['ที่เก็บข้อมูล', 'Storage', '512GB SSD'], ['หน้าจอ', 'Display', '15.6 นิ้ว FHD 144Hz'], ['ระบบปฏิบัติการ', 'OS', 'Windows 11 Home'], ['น้ำหนัก', 'Weight', '2.1 kg']],
  cpu: [['คอร์/เธรด', 'Cores/threads', '8/16'], ['ความเร็วบูสต์', 'Boost clock', '5.2 GHz'], ['แคช L3', 'L3 cache', '96MB'], ['การ์ดจอในตัว', 'Built-in graphics', 'มี']],
  mainboard: [['ชิปเซ็ต', 'Chipset', 'B650'], ['ขนาด', 'Form factor', 'ATX'], ['ช่องแรม', 'RAM slots', '4'], ['ช่อง M.2', 'M.2 slots', '3'], ['ไร้สาย', 'Wireless', 'Wi-Fi 7']],
  ram: [['ความจุ', 'Capacity', '32GB (16GB x2)'], ['บัส', 'Speed', '6000 MT/s'], ['ค่า CL', 'CAS latency', 'CL30']],
  gpu: [['ชิปกราฟิก', 'Graphics chip', 'GeForce RTX 5070'], ['หน่วยความจำ', 'Memory', '12GB GDDR7'], ['พอร์ต', 'Ports', 'HDMI x1, DisplayPort x3'], ['พาวเวอร์ที่แนะนำ', 'Recommended PSU', '650W']],
  storage: [['ความจุ', 'Capacity', '1TB'], ['อินเทอร์เฟซ', 'Interface', 'NVMe PCIe 4.0'], ['อ่านสูงสุด', 'Max read', '7,100 MB/s']],
  psu: [['กำลังไฟ', 'Output', '750W'], ['มาตรฐาน', 'Rating', '80+ Gold'], ['สายถอดได้', 'Modular', 'Full modular']],
  case: [['รองรับบอร์ด', 'Board support', 'ATX / mATX'], ['พัดลมที่ให้มา', 'Fans included', '2 ตัว'], ['การ์ดจอยาวสุด', 'Max GPU length', '360 mm']],
  cooler: [['ชนิด', 'Type', 'พัดลมทาวเวอร์คู่'], ['ขนาดพัดลม', 'Fan size', '120 mm x2'], ['ความสูง', 'Height', '155 mm']],
  monitor: [['ขนาด', 'Size', '27 นิ้ว'], ['ความละเอียด', 'Resolution', '2560 x 1440'], ['รีเฟรชเรต', 'Refresh rate', '180Hz'], ['พาเนล', 'Panel', 'IPS']],
  gear: [['การเชื่อมต่อ', 'Connection', 'ไร้สาย 2.4GHz'], ['เซนเซอร์', 'Sensor', '32,000 DPI'], ['น้ำหนัก', 'Weight', '60 g']],
};

// ช่องสำหรับระบบจัดสเปคที่หมวดนั้นใช้จริง
export const BUILD_FIELDS = {
  notebook: [],
  cpu: ['socket', 'watts', 'igpu'],
  mainboard: ['socket', 'ram_type', 'watts'],
  ram: ['ram_type', 'watts'],
  gpu: ['watts'],
  storage: ['watts'],
  psu: ['watts'],
  case: [],
  cooler: ['watts'],
  monitor: [],
  gear: [],
};

const PREFIX = { notebook: 'NB', cpu: 'CPU', mainboard: 'MB', ram: 'RAM', gpu: 'GPU', storage: 'SSD', psu: 'PSU', case: 'CASE', cooler: 'COOL', monitor: 'MON', gear: 'GEAR' };

// เลขถัดจากเลขสูงสุดของหมวด เช่น CPU-004
export function nextSku(category, products = []) {
  const prefix = PREFIX[category] ?? 'ITEM';
  const used = products.map((p) => Number(p.sku.match(new RegExp(`^${prefix}-(\\d+)$`, 'i'))?.[1] ?? 0));
  return `${prefix}-${String(Math.max(0, ...used) + 1).padStart(3, '0')}`;
}
