import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';

test('ร้านเริ่มจากว่าง บันทึกกิจกรรม แจ้งเตือนแยกฝั่ง และลบสินค้า', async (t) => {
  const schema = `test_events_${Date.now()}`;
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

  const browser = () => {
    const jar = new Map();
    return async (url, body, method = body ? 'POST' : 'GET') => {
      const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
        method,
        headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
      });
      for (const line of res.headers.getSetCookie()) {
        const [name, value] = line.split(';')[0].split('=');
        jar.set(name, value);
      }
      return { status: res.status, data: await res.json() };
    };
  };
  const admin = browser();
  const member = browser();
  const other = browser();

  assert.deepEqual((await member('/api/products')).data, []);
  await admin('/api/login', { username: 'admin', password: 'test-password' });
  const product = { sku: 'REAL-1', name: 'สินค้าจริง', category: 'gear', price: 100, stock: 7 };
  const { id } = (await admin('/api/admin/products', product)).data;
  const extra = (await admin('/api/admin/products', { ...product, sku: 'REAL-2', stock: 1 })).data.id;

  await member('/api/account/register', { phone: '0811111111', name: 'สมาชิก', password: 'password123' });
  await other('/api/account/register', { phone: '0822222222', name: 'อีกคน', password: 'password123' });
  const order = (await member('/api/orders', { customer: 'สมาชิก', phone: '0811111111', address: 'ที่อยู่', payment: 'transfer', items: [{ id, qty: 3 }] })).data;

  let inbox = (await admin('/api/admin/notifications')).data;
  assert.deepEqual(inbox.items.map((e) => e.kind).sort(), ['low_stock', 'order_new']);
  assert.equal(inbox.unread, 2);
  await admin('/api/admin/notifications/seen', { upTo: inbox.items[0].id });
  assert.equal((await admin('/api/admin/notifications')).data.unread, 0);

  // ลูกค้าได้แจ้งเตือนเฉพาะของตัวเอง และเฉพาะสิ่งที่ร้านทำ
  assert.equal((await member('/api/account/notifications')).data.unread, 0);
  const [row] = (await admin('/api/admin/orders')).data;
  await admin(`/api/admin/orders/${row.id}/status`, { status: 'paid' });
  const mine = (await member('/api/account/notifications')).data;
  assert.deepEqual(mine.items.map((e) => [e.kind, e.ref, e.detail]), [['order_status', order.code, 'paid']]);
  assert.equal((await other('/api/account/notifications')).data.items.length, 0);
  assert.equal((await browser()('/api/account/notifications')).status, 401);
  assert.equal((await member('/api/admin/notifications')).status, 401);

  // สินค้าที่มีคำสั่งซื้อแล้วลบไม่ได้ ที่ยังไม่เคยขายลบได้
  assert.equal((await admin(`/api/admin/products/${id}/delete`, {})).status, 409);
  assert.equal((await admin(`/api/admin/products/${extra}/delete`, {})).status, 200);
  assert.deepEqual((await admin('/api/admin/products')).data.map((p) => p.sku), ['REAL-1']);

  const kinds = (await admin('/api/admin/events')).data.map((e) => e.kind);
  for (const kind of ['product_added', 'product_deleted', 'order_new', 'order_status']) assert.ok(kinds.includes(kind), kind);
});
