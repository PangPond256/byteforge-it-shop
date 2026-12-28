// ข้อมูลตัวอย่าง (รุ่นและราคาสมมติ)

// [sku, ชื่อ, หมวด, แบรนด์, ราคา, สต็อก, socket, ram_type, watts]
const SEED = [
  ['CPU-001', 'Volt V5 6-Core', 'cpu', 'Volt', 4990, 15, 'V1', '', 65],
  ['CPU-002', 'Volt V7 8-Core', 'cpu', 'Volt', 9990, 8, 'V1', '', 105],
  ['CPU-003', 'Ion i5 10-Core', 'cpu', 'Ion', 6490, 12, 'I2', '', 125],
  ['MB-001', 'Forge B-V1 DDR5', 'mainboard', 'Forge', 3990, 10, 'V1', 'DDR5', 50],
  ['MB-002', 'Forge B-I2 DDR4', 'mainboard', 'Forge', 3290, 6, 'I2', 'DDR4', 50],
  ['RAM-001', 'Kite 16GB DDR5-6000', 'ram', 'Kite', 2190, 30, '', 'DDR5', 10],
  ['RAM-002', 'Kite 16GB DDR4-3200', 'ram', 'Kite', 1290, 25, '', 'DDR4', 10],
  ['GPU-001', 'Nova 4060 8GB', 'gpu', 'Nova', 11900, 7, '', '', 120],
  ['GPU-002', 'Nova 4080 16GB', 'gpu', 'Nova', 36900, 2, '', '', 320],
  ['SSD-001', 'Flux NVMe 1TB', 'storage', 'Flux', 2290, 40, '', '', 8],
  ['PSU-001', 'Core 550W Bronze', 'psu', 'Core', 1590, 18, '', '', 550],
  ['PSU-002', 'Core 850W Gold', 'psu', 'Core', 3990, 4, '', '', 850],
  ['CASE-001', 'Frame Mesh ATX', 'case', 'Frame', 1490, 14, '', '', 0],
  ['COOL-001', 'Breeze 120 Tower', 'cooler', 'Breeze', 790, 22, '', '', 5],
  ['MON-001', 'View 27" QHD 165Hz', 'monitor', 'View', 7490, 5, '', '', 0],
  ['GEAR-001', 'Tap Mechanical Keyboard', 'gear', 'Tap', 1290, 0, '', '', 0],
];

// sku: [รายละเอียด, สเปค, มีการ์ดจอในตัว]
export const DETAILS = {
  'CPU-001': ['ซีพียู 6 คอร์ เหมาะกับงานทั่วไปและเล่นเกมระดับกลาง', [['คอร์/เธรด', '6/12'], ['ความเร็วบูสต์', '4.6 GHz'], ['การ์ดจอในตัว', 'มี']], true],
  'CPU-002': ['ซีพียู 8 คอร์ สำหรับเล่นเกมหนักและงานตัดต่อ', [['คอร์/เธรด', '8/16'], ['ความเร็วบูสต์', '5.2 GHz'], ['การ์ดจอในตัว', 'มี']], true],
  'CPU-003': ['ซีพียู 10 คอร์ ต้องใช้คู่กับการ์ดจอแยก', [['คอร์/เธรด', '10/16'], ['ความเร็วบูสต์', '4.8 GHz'], ['การ์ดจอในตัว', 'ไม่มี']], false],
  'MB-001': ['เมนบอร์ด socket V1 รองรับแรม DDR5', [['ขนาด', 'mATX'], ['ช่องแรม', '4'], ['ช่อง M.2', '2']]],
  'MB-002': ['เมนบอร์ด socket I2 รองรับแรม DDR4', [['ขนาด', 'mATX'], ['ช่องแรม', '2'], ['ช่อง M.2', '1']]],
  'RAM-001': ['แรม 16GB ความเร็วสูง', [['ความจุ', '16GB (8GB x2)'], ['บัส', '6000 MT/s']]],
  'RAM-002': ['แรม 16GB ราคาประหยัด', [['ความจุ', '16GB (8GB x2)'], ['บัส', '3200 MT/s']]],
  'GPU-001': ['การ์ดจอสำหรับเล่นเกม 1080p', [['หน่วยความจำ', '8GB GDDR6'], ['พอร์ต', 'HDMI x1, DisplayPort x3']]],
  'GPU-002': ['การ์ดจอระดับสูง สำหรับ 4K และงานกราฟิก', [['หน่วยความจำ', '16GB GDDR6X'], ['พอร์ต', 'HDMI x1, DisplayPort x3']]],
  'SSD-001': ['SSD ความเร็วสูงสำหรับลงระบบและเกม', [['ความจุ', '1TB'], ['อินเทอร์เฟซ', 'NVMe PCIe 4.0'], ['อ่านสูงสุด', '5,000 MB/s']]],
  'PSU-001': ['พาวเวอร์ซัพพลายสำหรับเครื่องทั่วไป', [['กำลังไฟ', '550W'], ['มาตรฐาน', '80+ Bronze']]],
  'PSU-002': ['พาวเวอร์ซัพพลายสำหรับการ์ดจอแรง', [['กำลังไฟ', '850W'], ['มาตรฐาน', '80+ Gold']]],
  'CASE-001': ['เคสหน้าตาข่าย ระบายอากาศดี', [['รองรับบอร์ด', 'ATX / mATX'], ['พัดลมที่ให้มา', '3 ตัว']]],
  'COOL-001': ['ชุดระบายความร้อนแบบลม', [['ขนาดพัดลม', '120 mm'], ['ความสูง', '155 mm']]],
  'MON-001': ['จอ 27 นิ้ว คมชัดและลื่นไหล', [['ความละเอียด', '2560 x 1440'], ['รีเฟรชเรต', '165 Hz'], ['พาเนล', 'IPS']]],
  'GEAR-001': ['คีย์บอร์ดแมคคานิคอล', [['สวิตช์', 'Red'], ['การเชื่อมต่อ', 'USB-C']]],
};

export const ENGLISH = {
  'CPU-001': ['6-core CPU for everyday work and mid-range gaming', [['Cores/threads', '6/12'], ['Boost clock', '4.6 GHz'], ['Built-in graphics', 'Yes']]],
  'CPU-002': ['8-core CPU for heavy gaming and video editing', [['Cores/threads', '8/16'], ['Boost clock', '5.2 GHz'], ['Built-in graphics', 'Yes']]],
  'CPU-003': ['10-core CPU; needs a separate graphics card', [['Cores/threads', '10/16'], ['Boost clock', '4.8 GHz'], ['Built-in graphics', 'No']]],
  'MB-001': ['Socket V1 motherboard for DDR5 memory', [['Size', 'mATX'], ['RAM slots', '4'], ['M.2 slots', '2']]],
  'MB-002': ['Socket I2 motherboard for DDR4 memory', [['Size', 'mATX'], ['RAM slots', '2'], ['M.2 slots', '1']]],
  'RAM-001': ['Fast 16GB memory kit', [['Capacity', '16GB (8GB x2)'], ['Speed', '6000 MT/s']]],
  'RAM-002': ['Affordable 16GB memory kit', [['Capacity', '16GB (8GB x2)'], ['Speed', '3200 MT/s']]],
  'GPU-001': ['Graphics card for 1080p gaming', [['Memory', '8GB GDDR6'], ['Ports', 'HDMI x1, DisplayPort x3']]],
  'GPU-002': ['High-end graphics card for 4K and graphics work', [['Memory', '16GB GDDR6X'], ['Ports', 'HDMI x1, DisplayPort x3']]],
  'SSD-001': ['Fast SSD for the system and games', [['Capacity', '1TB'], ['Interface', 'NVMe PCIe 4.0'], ['Max read', '5,000 MB/s']]],
  'PSU-001': ['Power supply for general builds', [['Power', '550W'], ['Rating', '80+ Bronze']]],
  'PSU-002': ['Power supply for powerful graphics cards', [['Power', '850W'], ['Rating', '80+ Gold']]],
  'CASE-001': ['Mesh-front case with good airflow', [['Board support', 'ATX / mATX'], ['Fans included', '3']]],
  'COOL-001': ['Tower air cooler', [['Fan size', '120 mm'], ['Height', '155 mm']]],
  'MON-001': ['Sharp and smooth 27-inch monitor', [['Resolution', '2560 x 1440'], ['Refresh rate', '165 Hz'], ['Panel', 'IPS']]],
  'GEAR-001': ['Mechanical keyboard', [['Switches', 'Red'], ['Connection', 'USB-C']]],
};

export async function seedProducts(client) {
  if ((await client.query('SELECT 1 FROM products LIMIT 1')).rowCount) return;
  for (const row of SEED) {
    await client.query(
      `INSERT INTO products (sku,name,category,brand,price,stock,socket,ram_type,watts)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, row);
  }
}
