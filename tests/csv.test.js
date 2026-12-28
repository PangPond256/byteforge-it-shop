import test from 'node:test';
import assert from 'node:assert';
import { toCsv } from '../frontend/src/lib/csv.js';

test('CSV รายงาน: กันข้อความกลายเป็นสูตรใน Excel', () => {
  assert.ok(toCsv(['a'], [['=1+1']]).includes("'=1+1"));
});
