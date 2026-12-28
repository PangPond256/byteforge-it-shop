import test from 'node:test';
import assert from 'node:assert';
import { GAMES, checkGame } from '../shared/games.js';
import { buildPower, notebookPower, usageOf } from '../shared/performance.js';
import { recommend } from '../shared/pcBuilder.js';

const game = (id) => GAMES.find((g) => g.id === id);

test('ตัดสินระดับเกมจากความแรงของชิ้นส่วน', () => {
  const strong = buildPower({ cpu: { name: 'AMD Ryzen 7 7800X3D' }, gpu: { name: 'GeForce RTX 5070 Ti' }, ram: { name: '32GB' } });
  assert.equal(checkGame(game('cyberpunk'), strong).level, 'rec');
  const office = buildPower({ cpu: { name: 'AMD Ryzen 5 9600X', igpu: true }, ram: { name: '16GB' } });
  assert.equal(checkGame(game('cyberpunk'), office).level, 'no');
  assert.equal(checkGame(game('cs2'), buildPower({ cpu: { name: 'i5-12400F' }, gpu: { name: 'RTX 5050' }, ram: { name: '16GB' } })).level, 'min');
});

test('รุ่นที่ไม่รู้จักต้องบอกว่าประเมินไม่ได้ ไม่เดา', () => {
  const power = buildPower({ cpu: { name: 'Mystery CPU' }, gpu: { name: 'Mystery GPU' }, ram: { name: '16GB' } });
  assert.equal(checkGame(game('valorant'), power).level, 'unknown');
  assert.equal(usageOf(power), null);
});

test('โน้ตบุ๊ก: RTX 5070 Ti ต้องไม่ถูกจับเป็น 5070 และใช้คะแนนรุ่นพกพา', () => {
  const power = notebookPower({ name: 'A16 (Core 7 240H)', specs: [['การ์ดจอ', 'GeForce RTX 5070 Ti 12GB'], ['แรม', '32GB']] });
  assert.deepEqual(power, { cpu: 105, gpu: 170, ram: 32 });
});

test('จัดสเปคตามเกมที่เลือก', () => {
  const p = (id, category, name, price, extra = {}) => ({ id, category, name, price, stock: 1, watts: 0, specs: [], ...extra });
  const parts = [
    p(1, 'cpu', 'i5-12400F', 4000, { socket: 'A' }), p(2, 'mainboard', 'board', 3000, { socket: 'A', ram_type: 'DDR4' }),
    p(3, 'ram', '16GB', 1500, { ram_type: 'DDR4' }), p(4, 'gpu', 'RTX 5050', 9000), p(5, 'storage', 'ssd', 1000),
    p(6, 'case', 'case', 1000), p(7, 'psu', 'psu', 1500, { watts: 650 }),
  ];
  assert.equal(recommend(parts, 'gaming', 30000, 'th', ['rivals']).level, 'rec');
  assert.equal(recommend(parts, 'gaming', 30000, 'th', ['cyberpunk']).level, 'min');
  assert.ok(recommend(parts, 'gaming', 10000, 'th', ['rivals']).error);
});
