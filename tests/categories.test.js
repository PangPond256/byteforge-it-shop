import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';

test('หมวดหมู่: เพิ่ม ย้ายสินค้า ปิดหมวด และลบ', async (t) => {
  const schema = `test_categories_${Date.now()}`;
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
  let cookie = '';
  const call = async (url, body, method = body ? 'POST' : 'GET') => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method, headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body),
    });
    cookie = res.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
    return { status: res.status, data: await res.json() };
  };
  const shop = async () => (await call('/api/products')).data.map((p) => p.sku);

  assert.equal((await call('/api/admin/categories')).status, 401);
  await call('/api/login', { username: 'admin', password: 'test-password' });

  const { key } = (await call('/api/admin/categories', { th: 'หูฟัง', en: 'Headphones', icon: 'gear' })).data;
  assert.equal((await call('/api/admin/categories', { th: 'หูฟัง' })).status, 409);
  assert.equal((await call('/api/categories')).data.at(-1).th, 'หูฟัง');

  assert.equal((await call(`/api/admin/categories/${key}`, { th: 'หูฟังและไมค์', en: 'Audio', icon: 'monitor' }, 'PUT')).status, 200);
  assert.deepEqual((await call('/api/categories')).data.at(-1), { key, th: 'หูฟังและไมค์', en: 'Audio', icon: 'monitor', active: true, group: 'peripheral' });
  const { id } = (await call('/api/admin/products', { sku: 'H-1', name: 'หูฟังทดสอบ', category: key, price: 500, stock: 4 })).data;
  const mouse = (await call('/api/admin/products', { sku: 'G-1', name: 'เมาส์ทดสอบ', category: 'gear', price: 200, stock: 4 })).data.id;
  assert.equal((await call(`/api/admin/categories/${key}/products`, { ids: [mouse] })).data.updated, 1);
  assert.equal((await call(`/api/admin/categories/${key}`, {}, 'DELETE')).status, 409);
  assert.equal((await call('/api/admin/categories/gear', {}, 'DELETE')).status, 409);

  // ปิดหมวด: หน้าร้านไม่เห็น สั่งไม่ได้ และไม่นับเป็นของใกล้หมด
  await call(`/api/admin/categories/${key}`, { active: false }, 'PUT');
  assert.deepEqual(await shop(), []);
  const order = { customer: 'ก', phone: '0811111111', address: 'ที่อยู่', payment: 'cod', items: [{ id, qty: 1 }] };
  assert.equal((await call('/api/orders', order)).status, 404);
  assert.deepEqual((await call('/api/admin/summary')).data.lowStock, []);
  await call(`/api/admin/categories/${key}`, { active: true }, 'PUT');
  assert.equal((await shop()).length, 2);
  assert.equal((await call('/api/orders', order)).status, 200);

  // ปิดการขายรายตัว
  await call(`/api/admin/products/${mouse}/active`, { active: false }, 'PUT');
  assert.deepEqual(await shop(), ['H-1']);

  await call(`/api/admin/categories/gear/products`, { ids: [mouse] });
  const empty = (await call('/api/admin/categories', { th: 'ว่าง' })).data.key;
  assert.equal((await call(`/api/admin/categories/${empty}`, {}, 'DELETE')).status, 200);
});
