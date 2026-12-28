import test from 'node:test';
import assert from 'node:assert';
import { facetsFor, matchesSpecs } from '../shared/facets.js';
import { groupedCategories } from '../shared/catalog.js';
import { mentionedCategories } from '../backend/ai/intent.js';
import { CATEGORIES } from '../shared/catalog.js';

const product = (specs, extra = {}) => ({ socket: '', ram_type: '', specs: Object.entries(specs), ...extra });

test('ตัวกรองสเปก: จัดค่าเป็นกลุ่ม และกรองข้ามหัวข้อ', () => {
  const list = [
    product({ ความจุ: '16GB (8GB x2)', การเชื่อมต่อ: 'ไร้สาย 2.4GHz' }, { ram_type: 'DDR5' }),
    product({ ความจุ: '32GB', การเชื่อมต่อ: 'USB มีสาย' }, { ram_type: 'DDR4' }),
    product({ ความจุ: '16GB (แถวเดียว)', การเชื่อมต่อ: 'USB / Wi-Fi' }, { ram_type: 'DDR4' }),
  ];
  const facets = Object.fromEntries(facetsFor(list).map((f) => [f.id, f.options]));
  assert.deepEqual(facets.capacity, [['16GB', 2], ['32GB', 1]]);
  assert.deepEqual(Object.fromEntries(facets.connection), { มีสาย: 2, ไร้สาย: 2 });
  assert.deepEqual(facets.memory, [['DDR4', 2], ['DDR5', 1]]);
  assert.equal(facets.socket, undefined, 'ไม่มีข้อมูลให้เลือกก็ไม่แสดง');
  assert.deepEqual(list.map((p) => matchesSpecs(p, { capacity: ['16GB'], memory: ['DDR4'] })), [false, false, true]);
  assert.deepEqual(list.map((p) => matchesSpecs(p, { capacity: ['16GB', '32GB'] })), [true, true, true]);
});

test('เมนูหมวด: จัดกลุ่ม และคำค้นของแชตตามหมวดที่แยกใหม่', (t) => {
  const before = { ...CATEGORIES };
  t.after(() => Object.assign(CATEGORIES, before));
  CATEGORIES['cat-mouse'] = { th: 'เมาส์', en: 'Mouse', group: 'peripheral' };
  const groups = groupedCategories();
  assert.deepEqual(groups.map((g) => g.id), ['parts', 'ready', 'peripheral']);
  assert.ok(groups[2].entries.some(([key]) => key === 'cat-mouse'));
  assert.deepEqual(mentionedCategories('มีเมาส์ไหม'), ['cat-mouse']);
  assert.deepEqual(mentionedCategories('มีคีย์บอร์ดไหม'), ['gear']);
  delete CATEGORIES['cat-mouse'];
});
