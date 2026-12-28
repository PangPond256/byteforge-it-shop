// กฎจัดสเปคคอม: ความเข้ากันได้ของชิ้นส่วนและการแนะนำตามงบ
import { GAMES, checkGame } from './games.js';
import { buildPower } from './performance.js';
export const BUILD_SLOTS = ['cpu', 'mainboard', 'ram', 'gpu', 'storage', 'psu', 'case', 'cooler'];

export function checkBuild({ cpu, mainboard, ram, psu, ...rest }, lang = 'th') {
  const warnings = [];
  const add = (th, en) => warnings.push(lang === 'en' ? en : th);
  if (cpu && mainboard && cpu.socket !== mainboard.socket) {
    add(`ซีพียู socket ${cpu.socket} ใช้กับเมนบอร์ด socket ${mainboard.socket} ไม่ได้`,
      `CPU socket ${cpu.socket} does not fit a ${mainboard.socket} motherboard`);
  }
  if (ram && mainboard && ram.ram_type !== mainboard.ram_type) {
    add(`เมนบอร์ดรองรับ ${mainboard.ram_type} แต่เลือกแรม ${ram.ram_type}`,
      `The motherboard takes ${mainboard.ram_type} but the RAM is ${ram.ram_type}`);
  }
  const load = [cpu, mainboard, ram, ...Object.values(rest)].reduce((s, p) => s + (p?.watts || 0), 0);
  const need = Math.ceil(load * 1.3); // เผื่อ 30%
  if (psu && psu.watts < need) {
    add(`พาวเวอร์ซัพพลาย ${psu.watts}W ไม่พอ ควรมีอย่างน้อย ${need}W`,
      `A ${psu.watts}W power supply is too small; you need at least ${need}W`);
  }
  return warnings;
}

export const PART_HELP = {
  notebook: { th: 'คอมพิวเตอร์พกพา ใช้ได้ทันที ไม่ต้องประกอบ', en: 'A ready-to-use portable computer' },
  cpu: { th: 'สมองของเครื่อง ยิ่งแรงยิ่งทำงานเร็ว', en: 'The brain of the PC; faster means quicker work' },
  mainboard: { th: 'แผงวงจรหลักที่ต่อทุกชิ้นเข้าด้วยกัน ต้องตรงรุ่นกับซีพียู', en: 'Connects everything together; must match the CPU' },
  ram: { th: 'พื้นที่พักงาน ยิ่งมากเปิดหลายโปรแกรมได้ลื่น', en: 'Working space; more lets you run more programs smoothly' },
  gpu: { th: 'สร้างภาพ สำคัญมากสำหรับเกมและงานกราฟิก', en: 'Draws the picture; vital for games and graphics' },
  storage: { th: 'ที่เก็บระบบปฏิบัติการ โปรแกรม และไฟล์', en: 'Holds the operating system, programs and files' },
  psu: { th: 'จ่ายไฟให้ทุกชิ้น ต้องมีกำลังพอ', en: 'Powers every part; needs enough wattage' },
  case: { th: 'ตัวถังเครื่อง', en: 'The box that holds it all' },
  cooler: { th: 'ช่วยให้ซีพียูไม่ร้อนเกินไป', en: 'Keeps the CPU from overheating' },
};

export const USES = {
  office: {
    name: { th: 'ทำงานเอกสาร / เรียน', en: 'Office / study' },
    note: { th: 'เน้นคุ้มราคา ใช้การ์ดจอในตัวถ้ามี', en: 'Best value, uses built-in graphics if possible' },
  },
  gaming: {
    name: { th: 'เล่นเกม', en: 'Gaming' },
    note: { th: 'ทุ่มงบให้การ์ดจอก่อน', en: 'Puts the budget into the graphics card' },
  },
  creator: {
    name: { th: 'ตัดต่อ / กราฟิก', en: 'Video / graphics work' },
    note: { th: 'เน้นซีพียูและการ์ดจอ', en: 'Favours CPU and graphics card' },
  },
};

// คะแนนความเหมาะสมของชุด ยิ่งมากยิ่งดี (office เลือกชุดที่ถูกที่สุด)
const SCORE = {
  office: () => 0,
  gaming: ({ cpu, gpu, ram }) => gpu.price * 3 + cpu.price + ram.price,
  creator: ({ cpu, gpu, ram }) => cpu.price * 3 + gpu.price * 2 + ram.price * 2,
};

// ชุดนี้ถึงระดับที่ต้องการของทุกเกมที่เลือกไหม (เกมที่ไม่มีสเปคแนะนำใช้ขั้นต่ำ)
const runsAll = (parts, games, level) => games.every((game) => {
  const result = checkGame(game, buildPower(parts)).level;
  return result === 'rec' || (result === 'min' && (level === 'min' || !game.rec));
});

export function recommend(products, use, budget, lang = 'th', gameIds = []) {
  const games = GAMES.filter((g) => gameIds.includes(g.id));
  if (!games.length) return search(products, use, budget, lang);
  // ลองให้ผ่านสเปคแนะนำก่อน ถ้างบไม่ถึงจึงยอมแค่ขั้นต่ำ
  const rec = search(products, use, budget, lang, (parts) => runsAll(parts, games, 'rec'));
  if (rec.parts) return { ...rec, level: 'rec' };
  const min = search(products, use, budget, lang, (parts) => runsAll(parts, games, 'min'));
  return min.parts ? { ...min, level: 'min' } : min;
}

function search(products, use, budget, lang, accept = () => true) {
  const of = (cat) => products.filter((p) => p.category === cat && p.stock > 0)
    .sort((a, b) => a.price - b.price);
  const [storage] = of('storage');
  const [pcCase] = of('case');
  const [cooler] = of('cooler');
  const short = lang === 'en' ? 'Not enough parts in stock for a full build' : 'สินค้าในสต็อกยังไม่พอจัดครบชุด';
  if (!storage || !pcCase) return { error: short };

  let best = null;
  let cheapest = null;
  for (const cpu of of('cpu')) {
    const boards = of('mainboard').filter((m) => m.socket && m.socket === cpu.socket);
    const gpus = use === 'office' && cpu.igpu ? [null] : of('gpu');
    for (const mainboard of boards) {
      for (const ram of of('ram').filter((r) => r.ram_type && r.ram_type === mainboard.ram_type)) {
        for (const gpu of gpus) {
          const parts = { cpu, mainboard, ram, ...(gpu && { gpu }), storage, case: pcCase, ...(cooler && { cooler }) };
          const psu = of('psu').find((p) => !checkBuild({ ...parts, psu: p }).length);
          if (!psu || !accept(parts)) continue;
          parts.psu = psu;
          const total = Object.values(parts).reduce((s, p) => s + p.price, 0);
          if (!cheapest || total < cheapest) cheapest = total;
          if (total > budget) continue;
          const score = SCORE[use](parts);
          if (!best || score > best.score || (score === best.score && total < best.total)) {
            best = { parts, total, score };
          }
        }
      }
    }
  }
  if (best) return { parts: best.parts, total: best.total };
  if (!cheapest) return { error: short };
  return {
    error: lang === 'en'
      ? `Budget too low. The cheapest build for this is ${cheapest.toLocaleString('en-US')} baht`
      : `งบไม่พอ ชุดที่ถูกที่สุดสำหรับงานนี้ราคา ${cheapest.toLocaleString('th-TH')} บาท`,
  };
}

// ชิ้นส่วนที่ใช้คู่กับสินค้านี้ได้ (เฉพาะคู่ที่ตรวจได้จริงจาก socket และชนิดแรม)
const COMPANIONS = { cpu: ['mainboard'], mainboard: ['cpu', 'ram'], ram: ['mainboard'] };

export function companions(product, products) {
  return (COMPANIONS[product.category] || []).map((category) => ({
    category,
    items: products.filter((p) => p.category === category && p.stock > 0 &&
      checkBuild({ [product.category]: product, [category]: p }).length === 0),
  })).filter((group) => group.items.length);
}
