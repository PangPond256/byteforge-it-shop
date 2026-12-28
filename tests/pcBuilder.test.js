import test from 'node:test';
import assert from 'node:assert';
import { checkBuild } from '../shared/pcBuilder.js';

test('ตรวจความเข้ากันได้ของสเปค', () => {
  const cpu = { socket: 'V1', watts: 100 };
  const mainboard = { socket: 'I2', ram_type: 'DDR4', watts: 50 };
  const ram = { ram_type: 'DDR5', watts: 10 };
  assert.equal(checkBuild({ cpu, mainboard, ram, psu: { watts: 100 } }).length, 3);
  assert.deepEqual(checkBuild({ cpu, psu: { watts: 550 } }), []);
});
