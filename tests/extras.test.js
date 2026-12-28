import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';
import { couponDiscount } from '../shared/coupon.js';

test('คิดส่วนลดคูปอง', () => {
  assert.equal(couponDiscount({ type: 'percent', value: 10, max_discount: 0 }, 1999), 199);
  assert.equal(couponDiscount({ type: 'percent', value: 10, max_discount: 500 }, 20000), 500);
  assert.equal(couponDiscount({ type: 'baht', value: 500 }, 300), 300);
});

test('คูปองและรีวิวจากผู้ซื้อจริง', async (t) => {
  const schema = `test_extras_${Date.now()}`;
  const setup = new pg.Client({ connectionString: config.connectionString });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  const ai = { async *chat() { yield 'ตอบ'; } };
  const { app, pool } = await createApp({ connectionString: config.connectionString, schema, seed: true, adminPassword: 'test-password', ai });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(async () => {
    server.close();
    await pool.end();
    await setup.query(`DROP SCHEMA ${schema} CASCADE`);
    await setup.end();
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  let cookie = '';
  const call = async (url, body, method = body ? 'POST' : 'GET') => {
    const res = await fetch(base + url, {
      method, headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body),
    });
    cookie = res.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
    return { status: res.status, data: await res.json() };
  };

  assert.equal((await call('/api/admin/coupons')).status, 401);
  assert.equal((await call('/api/login', { username: 'admin', password: 'test-password' })).status, 200);
  const coupon = { code: 'save10', type: 'percent', value: 10, min_total: 100, usage_limit: 1 };
  assert.equal((await call('/api/admin/coupons', coupon)).status, 200);
  assert.equal((await call('/api/admin/coupons', coupon)).status, 409);
  assert.equal((await call('/api/admin/coupons', { code: 'OLD', type: 'baht', value: 50, expires_on: '2020-01-01' })).status, 200);
  assert.equal((await call('/api/admin/coupons', { code: 'BAD', type: 'percent', value: 100 })).status, 400);
  assert.deepEqual((await call('/api/coupons')).data.map((c) => c.code), ['SAVE10']);

  const product = (await call('/api/products')).data.find((p) => p.stock >= 3 && p.price >= 100);
  const items = [{ id: product.id, qty: 1 }];
  assert.equal((await call('/api/coupons/check', { code: 'OLD', items })).status, 409);
  assert.equal((await call('/api/coupons/check', { code: 'NOPE', items })).status, 404);
  const checked = await call('/api/coupons/check', { code: ' save10 ', items });
  assert.equal(checked.data.discount, Math.floor(product.price / 10));

  const order = { customer: 'สมชาย ใจดี', phone: '0810000000', address: 'ที่อยู่', payment: 'cod', items, coupon: 'SAVE10' };
  const placed = await call('/api/orders', order);
  assert.equal(placed.data.total, product.price - checked.data.discount);
  // สิทธิ์หมดแล้ว
  assert.equal((await call('/api/orders', order)).status, 409);

  const who = { code: placed.data.code, phone: order.phone };
  const review = { ...who, product: product.id, rating: 4, comment: 'ใช้ดี' };
  assert.equal((await call('/api/track/review', review)).status, 409); // ยังไม่สำเร็จ
  const id = (await call('/api/admin/orders')).data.orders.find((o) => o.code === who.code).id;
  for (const status of ['shipped', 'completed']) await call(`/api/admin/orders/${id}/status`, { status });
  assert.equal((await call('/api/track/review', { ...review, phone: '0899999999' })).status, 404);
  assert.equal((await call('/api/track/review', { ...review, rating: 6 })).status, 400);
  const tracked = await call('/api/track/review', review);
  assert.equal(tracked.status, 200);
  assert.equal(tracked.data.items[0].my_rating, 4);
  assert.equal(tracked.data.discount, checked.data.discount);
  assert.equal((await call('/api/track/review', review)).status, 409);

  const [shown] = (await call(`/api/products/${product.id}/reviews`)).data;
  assert.equal(shown.name, 'สม***');
  assert.equal((await call('/api/products')).data.find((p) => p.id === product.id).rating, 4);
  await call(`/api/admin/reviews/${shown.id}`, { hidden: true }, 'PUT');
  assert.equal((await call(`/api/products/${product.id}/reviews`)).data.length, 0);
  assert.equal((await call('/api/products')).data.find((p) => p.id === product.id).reviews, 0);

  // ลดราคาทั้งหมวด: ราคาที่คิดเงินต้องเป็นราคาลด แล้วคูปองลดต่อจากราคานั้น
  const before = (await call('/api/products')).data.filter((p) => p.category === 'gpu');
  assert.equal((await call('/api/admin/sale', { category: 'gpu', percent: 10 })).data.updated, before.length);
  const after = (await call('/api/products')).data.filter((p) => p.category === 'gpu');
  for (const p of after) {
    assert.equal(p.price, Math.floor((p.list_price * 90) / 1000) * 10);
  }
  const card = after.find((p) => p.stock > 0);
  assert.equal((await call('/api/admin/coupons', { code: 'EXTRA100', type: 'baht', value: 100 })).status, 200);
  const sold = await call('/api/orders', { ...order, items: [{ id: card.id, qty: 1 }], coupon: 'EXTRA100' });
  assert.equal(sold.data.total, card.price - 100);
  await call('/api/admin/sale', { category: 'all', percent: 0 });
  assert.ok((await call('/api/products')).data.every((p) => !p.list_price));
  assert.equal((await call('/api/admin/sale', { category: 'gpu', percent: 95 })).status, 400);

  // เกณฑ์เตือนสต็อก
  assert.equal((await call('/api/admin/summary')).data.alertAt, 5);
  await call('/api/admin/stock-alert', { level: 0 }, 'PUT');
  assert.ok((await call('/api/admin/summary')).data.lowStock.every((p) => p.stock === 0));

  // คูปองที่ใช้แล้วลบไม่ได้
  assert.equal((await call('/api/admin/coupons/SAVE10', {}, 'DELETE')).status, 409);
  assert.equal((await call('/api/admin/coupons/OLD', {}, 'DELETE')).status, 200);
});
