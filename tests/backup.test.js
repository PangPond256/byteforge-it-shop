import test from 'node:test';
import assert from 'node:assert';
import { autoBackups, expired } from '../backend/services/backup.js';

test('ลบเฉพาะไฟล์สำรองอัตโนมัติที่เก่าเกินจำนวนที่เก็บ', () => {
  const files = ['byteforge-auto-20260103-000000.sql', 'byteforge-20260101-mine.sql', 'byteforge-auto-20260101-000000.sql',
    'byteforge-auto-20260102-000000.sql', 'byteforge-auto-20260104-000000.sql.tmp', 'notes.txt'];
  assert.equal(autoBackups(files).length, 3);
  assert.deepEqual(expired(files, 2), ['byteforge-auto-20260101-000000.sql']);
  assert.deepEqual(expired(files, 10), []);
});
