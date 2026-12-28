// สเปคที่ผู้พัฒนาเกมประกาศไว้ (ตรวจเมื่อ 28 ธ.ค. 2026: หน้า Steam และหน้าช่วยเหลือของ Riot)
// text = ข้อความตามประกาศ, cpu/gpu = คะแนนตามสเกลใน performance.js, ram = GB
// เกมอัปเดตแล้วสเปคอาจเปลี่ยน ควรตรวจซ้ำเป็นระยะ
const spec = (cpu, gpu, ram, text) => ({ cpu, gpu, ram, text });
const steam = (id) => `https://store.steampowered.com/app/${id}/`;

export const GAMES = [
  { id: 'valorant', name: 'VALORANT', alias: /valorant|วาโล/i, source: 'https://support.riotgames.com/en-us/valorant/support-tools/minimum-recommended-pc-specs',
    min: spec(15, 5, 4, 'i3-540 / Athlon 200GE · Intel HD 4000 / R5 220 · RAM 4GB (30 FPS)'),
    rec: spec(30, 9, 4, 'i3-4150 / Ryzen 3 1200 · GT 730 / R7 240 · RAM 4GB (60 FPS)') },
  { id: 'lol', name: 'League of Legends', alias: /league of legends|\blol\b|ลีกออฟ/i, source: 'https://support.riotgames.com/en-us/league-of-legends/performance/minimum-and-recommended-system-requirements-league-of-legends',
    min: spec(14, 6, 2, 'i3-530 / FX-4100 · GeForce 400 / HD 6570 / HD 4600 · RAM 2GB'),
    rec: spec(35, 30, 4, 'i5-8250 / Ryzen 3 1200 · GTX 560 / HD 6950 / UHD 630 · RAM 4GB') },
  { id: 'cs2', name: 'Counter-Strike 2', alias: /counter.?strike|\bcs\s?2\b|\bcs:?go\b/i, source: steam(730),
    min: spec(20, 15, 8, 'ซีพียู 4 เธรด (i5-750 ขึ้นไป) · การ์ดจอ 1GB DirectX 11 · RAM 8GB'),
    rec: null },
  { id: 'pubg', name: 'PUBG: Battlegrounds', alias: /pubg|พับจี/i, source: steam(578080),
    min: spec(28, 38, 8, 'i5-4430 / FX-6300 · GTX 960 / R7 370 · RAM 8GB'),
    rec: spec(50, 60, 16, 'i5-6600K / Ryzen 5 1600 · GTX 1060 3GB / RX 580 · RAM 16GB') },
  { id: 'delta', name: 'Delta Force', alias: /delta force|เดลต้า/i, source: steam(2507950),
    min: spec(28, 35, 8, 'i3-4150 / FX-6300 · GTX 660 / HD 7870 / Arc A380 · RAM 8GB'),
    rec: spec(45, 58, 16, 'i5-6500 / Ryzen 5 1500X · GTX 1060 / RX 5500 XT / Arc A580 · RAM 16GB') },
  { id: 'apex', name: 'Apex Legends', alias: /\bapex\b|เอเพ็กซ์/i, source: steam(1172470),
    min: spec(22, 30, 6, 'i3-6300 / FX-4350 · HD 7790 / GTX 950 · RAM 6GB'),
    rec: spec(52, 60, 8, 'Ryzen 5 · GTX 970 / R9 290 · RAM 8GB') },
  { id: 'rivals', name: 'Marvel Rivals', alias: /marvel rivals|มาร์เวล/i, source: steam(2767030),
    min: spec(50, 60, 16, 'i5-6600K / Ryzen 5 1600X · GTX 1060 / RX 580 / Arc A380 · RAM 16GB'),
    rec: spec(75, 90, 16, 'i5-10400 / Ryzen 5 5600X · RTX 2060 / RX 5700 XT / Arc A750 · RAM 16GB') },
  { id: 'gta5', name: 'GTA V Enhanced', alias: /\bgta\b|จีทีเอ|fivem/i, source: steam(3240220),
    min: spec(35, 30, 8, 'i7-4770 / FX-9590 · GTX 1630 / RX 6400 · RAM 8GB'),
    rec: spec(72, 100, 16, 'i5-9600K / Ryzen 5 3600 · RTX 3060 / RX 6600 XT · RAM 16GB') },
  { id: 'elden', name: 'Elden Ring', alias: /elden|เอลเดน/i, source: steam(1245620),
    min: spec(65, 60, 12, 'i5-8400 / Ryzen 3 3300X · GTX 1060 3GB / RX 580 · RAM 12GB'),
    rec: spec(75, 80, 16, 'i7-8700K / Ryzen 5 3600X · GTX 1070 / Vega 56 · RAM 16GB') },
  { id: 'wukong', name: 'Black Myth: Wukong', alias: /wukong|black myth|หงอคง/i, source: steam(2358720),
    min: spec(52, 60, 16, 'i5-8400 / Ryzen 5 1600 · GTX 1060 6GB / RX 580 · RAM 16GB'),
    rec: spec(80, 90, 16, 'i7-9700 / Ryzen 5 5500 · RTX 2060 / RX 5700 XT / Arc A750 · RAM 16GB') },
  { id: 'mhwilds', name: 'Monster Hunter Wilds', alias: /monster hunter|มอนฮัน/i, source: steam(2246340),
    min: spec(75, 70, 16, 'i5-10400 / i3-12100 / Ryzen 5 3600 · GTX 1660 / RX 5500 XT · RAM 16GB (30 FPS ปรับต่ำสุด)'),
    rec: spec(75, 100, 16, 'i5-10400 / i3-12100 / Ryzen 5 3600 · RTX 2060 Super / RX 6600 · RAM 16GB (60 FPS ปรับกลาง เปิด Frame Generation)') },
  { id: 'cyberpunk', name: 'Cyberpunk 2077', alias: /cyberpunk|ไซเบอร์พังก์|ไซเบอร์พังค์/i, source: steam(1091500),
    min: spec(52, 60, 12, 'i7-6700 / Ryzen 5 1600 · GTX 1060 6GB / RX 580 / Arc A380 · RAM 12GB'),
    rec: spec(115, 105, 16, 'i7-12700 / Ryzen 7 7800X3D · RTX 2060 Super / RX 5700 XT / Arc A770 · RAM 16GB') },
];

const PARTS = [['gpu', 'การ์ดจอ', 'graphics'], ['cpu', 'ซีพียู', 'CPU'], ['ram', 'แรม', 'RAM']];

// level: rec = ผ่านสเปคแนะนำ, min = ผ่านแค่ขั้นต่ำ, no = ไม่ผ่าน, unknown = ข้อมูลไม่พอ
export function checkGame(game, power, lang = 'th') {
  const below = (need) => PARTS.filter(([key]) => power[key] !== null && power[key] < need[key])
    .map(([, th, en]) => (lang === 'en' ? en : th));
  const unknown = PARTS.filter(([key]) => power[key] === null).map(([, th, en]) => (lang === 'en' ? en : th));
  const weakMin = below(game.min);
  if (weakMin.length) return { level: 'no', weak: weakMin };
  if (unknown.length) return { level: 'unknown', weak: unknown };
  if (!game.rec) return { level: 'min', weak: [] };
  const weakRec = below(game.rec);
  return weakRec.length ? { level: 'min', weak: weakRec } : { level: 'rec', weak: [] };
}
