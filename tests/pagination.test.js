import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';

test('หลังบ้านแบ่งหน้าคำสั่งซื้อ กรองตามสถานะ และค้นหาได้ทุกหน้า', async (t) => {
  const schema = `test_pages_${Date.now()}`;
  const setup = new pg.Client({ connectionString: config.connectionString });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  const { app, pool } = await createApp({ connectionString: config.connectionString, schema, adminPassword: 'test-password' });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(async () => {
    server.close();
    await pool.end();
    await setup.query(`DROP SCHEMA ${schema} CASCADE`);
    await setup.end();
  });

  // คำสั่งซื้อ 45 รายการ: ลำดับ 1-5 ยกเลิก ที่เหลือรอลูกค้าโอน
  await pool.query(`INSERT INTO orders (code, customer, phone, address, payment, total, status)
    SELECT 'BFTEST' || lpad(n::text, 3, '0'), 'ลูกค้า ' || n, '0800000000', 'ที่อยู่', 'transfer', 100,
      CASE WHEN n <= 5 THEN 'cancelled' ELSE 'pending' END FROM generate_series(1, 45) AS n`);

  const base = `http://127.0.0.1:${server.address().port}/api`;
  const login = await fetch(`${base}/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'test-password' }),
  });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const list = async (query = '') => (await fetch(`${base}/admin/orders${query}`, { headers: { cookie } })).json();

  const first = await list();
  assert.deepEqual([first.total, first.pages, first.page, first.orders.length], [45, 3, 1, 20]);
  assert.equal(first.orders[0].code, 'BFTEST045');
  assert.deepEqual([first.counts.all, first.counts.unpaid, first.counts.cancelled, first.counts.slips], [45, 40, 5, 0]);

  const last = await list('?page=99');
  assert.deepEqual([last.page, last.orders.length, last.orders.at(-1).code], [3, 5, 'BFTEST001']);

  const cancelled = await list('?status=cancelled');
  assert.deepEqual([cancelled.total, cancelled.pages], [5, 1]);

  // ค้นเจอรายการเก่าที่อยู่หน้าสุดท้าย และเครื่องหมาย % ไม่ถูกใช้เป็นตัวแทนอักษร
  assert.deepEqual((await list('?q=bftest002')).orders.map((o) => o.code), ['BFTEST002']);
  assert.equal((await list('?q=%25')).total, 0);
  assert.equal((await list('?status=constructor')).total, 45);
});
