// คะแนนความแรงโดยประมาณของชิป ใช้เทียบกับสเปคเกมเท่านั้น (ร้านประเมินเอง ไม่ใช่ผลทดสอบจริง)
// สเกล: การ์ดจอ RTX 3060 = 100, ซีพียู i5-12400 = 100
// เรียงรุ่นที่ชื่อเจาะจงกว่าไว้ก่อน เช่น "5070 Ti" ต้องมาก่อน "5070"
const DESKTOP_GPU = [
  [/RTX\s*5070\s*Ti/i, 265], [/RTX\s*5070/i, 210], [/RTX\s*5060\s*Ti/i, 160], [/RTX\s*5060/i, 130],
  [/RTX\s*5050/i, 105], [/RX\s*9070/i, 245], [/RX\s*9060\s*XT/i, 165], [/Arc\s*B580/i, 115],
];
// การ์ดจอโน้ตบุ๊กช้ากว่ารุ่นชื่อเดียวกันบนเดสก์ท็อป และชิปในตัวซีพียูช้ากว่ามาก
const NOTEBOOK_GPU = [
  [/RTX\s*5070\s*Ti/i, 170], [/RTX\s*5060/i, 110], [/Radeon\s*610M/i, 10], [/Radeon\s*740M/i, 22],
  [/Arc\s*Graphics/i, 35], [/Radeon\s*Graphics/i, 18], [/ออนบอร์ด|integrated|built-in/i, 18],
];
const CPU = [
  // เดสก์ท็อป
  [/i5-12400/i, 100], [/i5-14400/i, 110], [/Ryzen 5 5600X/i, 90], [/Ryzen 7 5700X/i, 98],
  [/Ryzen 5 7600X/i, 120], [/Ryzen 5 9600X/i, 135], [/Ryzen 7 7800X3D/i, 150], [/Ryzen 7 9800X3D/i, 175],
  [/Ultra 5 250K/i, 135],
  // โน้ตบุ๊ก
  [/Ryzen 5 7520U/i, 55], [/Ryzen 5 7530U/i, 72], [/Ryzen 5 220\b/i, 85], [/Ryzen 5 150\b/i, 85],
  [/Core 5 320\b/i, 85], [/Core 5 210H/i, 90], [/Core 7 150U/i, 80], [/Core 7 240H/i, 105],
  [/Ultra 5 125H/i, 90], [/i5-1334U/i, 70],
];

const score = (table, text) => table.find(([name]) => name.test(text))?.[1] ?? null;
const describe = (p) => [p.name, ...(p.specs || []).map(([, value]) => value)].join(' | ');
const specValue = (p, label) => (p.specs || []).find(([key]) => label.test(key))?.[1] ?? '';
const gigabytes = (text) => Number(/(\d+)\s*GB/i.exec(text)?.[1]) || null;

// ความแรงของเครื่องจากชิ้นส่วนที่เลือก: ค่า null = ไม่มีข้อมูลพอจะประเมิน
export function buildPower({ cpu, gpu, ram }) {
  let gpuScore = null;
  if (gpu) gpuScore = score(DESKTOP_GPU, describe(gpu));
  else if (cpu?.igpu) gpuScore = 10; // ชิปในตัวซีพียูเดสก์ท็อป
  return {
    cpu: cpu ? score(CPU, cpu.name) : null,
    gpu: gpuScore,
    ram: ram ? gigabytes(ram.name) : null,
  };
}

export function notebookPower(product) {
  const chip = specValue(product, /^(การ์ดจอ|graphics|gpu)$/i);
  return {
    cpu: score(CPU, describe(product)),
    gpu: score(NOTEBOOK_GPU, chip),
    ram: gigabytes(specValue(product, /^(แรม|ram|memory)$/i)),
  };
}

// ลักษณะการใช้งานที่เหมาะ ดูจากความแรงการ์ดจอและแรม
export function usageOf({ gpu, ram }, lang = 'th') {
  if (gpu === null) return null;
  const list = [
    [0, 'งานเอกสาร เรียนออนไลน์ ดูหนัง และเกมเบาๆ', 'Documents, online classes, video and very light games'],
    [30, 'งานทั่วไปและเกมออนไลน์ที่กินสเปคน้อย', 'General work and lightweight online games'],
    [95, 'เล่นเกมที่ความละเอียด 1080p และตัดต่อวิดีโอเบื้องต้น', '1080p gaming and basic video editing'],
    [160, 'เล่นเกม 1080p ปรับสูง หรือ 1440p และตัดต่อวิดีโอ', 'High-setting 1080p or 1440p gaming, video editing'],
    [240, 'เล่นเกม 1440p ปรับสูง และงานกราฟิกหนัก', 'High-setting 1440p gaming and heavy graphics work'],
  ];
  const [, th, en] = list.findLast(([from]) => gpu >= from);
  const note = ram !== null && ram < 16
    ? (lang === 'en' ? ' (8GB of RAM limits heavy games and editing)' : ' (แรมต่ำกว่า 16GB จะติดขัดกับเกมหนักและงานตัดต่อ)') : '';
  return (lang === 'en' ? en : th) + note;
}
