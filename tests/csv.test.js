import test from 'node:test';
import assert from 'node:assert';
import { parseCounts, toCsv } from '../frontend/src/lib/csv.js';

test('ไฟล์ CSV นับสต็อก', () => {
  const { counts, bad } = parseCounts('\uFEFF"sku","name","counted"\r\n"A-1","x, y","3"\r\nA-1,x,2\r\nB-2,y,abc\r\nC-3,z,');
  assert.deepEqual([...counts], [['A-1', 5]]);
  assert.deepEqual(bad, [4]);
  assert.ok(toCsv(['a'], [['=1+1']]).includes("'=1+1"));
});
