import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { matchProducts } from '../backend/ai/intent.js';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';
import { createOrder, expireUnpaid } from '../backend/services/orders.js';
import { PAY_WITHIN_HOURS } from '../shared/catalog.js';

test('คำสั่งซื้อโอนเงินที่ไม่แนบสลิปเกินกำหนดถูกยกเลิกและคืนสต็อก', async (t) => {
  const schema = `test_orders_${Date.now()}`;
  const setup = new pg.Client({ connectionString: config.connectionString });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  const { pool, db } = await createApp({ connectionString: config.connectionString, schema, seed: true, adminPassword: 'test-password' });
  t.after(async () => {
    await pool.end();
    await setup.query(`DROP SCHEMA ${schema} CASCADE`);
    await setup.end();
  });

  const product = await db.get('SELECT id, stock FROM products WHERE stock >= 10 AND active ORDER BY id LIMIT 1');
  const stock = async () => (await db.get('SELECT stock FROM products WHERE id = $1', [product.id])).stock;
  const place = async (payment, hoursAgo) => {
    const { code } = await createOrder(db, {
      customer: 'ทดสอบ', phone: '0812345678', address: 'ที่อยู่ทดสอบ', payment, items: [{ id: product.id, qty: 1 }],
    });
    const { id } = await db.get(
      'UPDATE orders SET created_at = now() - make_interval(hours => $2) WHERE code = $1 RETURNING id', [code, hoursAgo]);
    return id;
  };
  const status = async (id) => (await db.get('SELECT status FROM orders WHERE id = $1', [id])).status;

  const late = PAY_WITHIN_HOURS + 1;
  const overdue = await place('transfer', late);
  const recent = await place('transfer', PAY_WITHIN_HOURS - 1);
  const cod = await place('cod', late);
  const withSlip = await place('transfer', late);
  await db.pool.query("INSERT INTO payment_slips (order_id, mime, data) VALUES ($1, 'image/png', 'x')", [withSlip]);

  assert.equal(await stock(), product.stock - 4);
  assert.equal(await expireUnpaid(db), 1);
  assert.deepEqual(await Promise.all([overdue, recent, cod, withSlip].map(status)), ['cancelled', 'pending', 'pending', 'pending']);
  assert.equal(await stock(), product.stock - 3);
  // รันซ้ำต้องไม่คืนสต็อกซ้ำ
  assert.equal(await expireUnpaid(db), 0);
  assert.equal(await stock(), product.stock - 3);
});

test('ผู้ช่วย AI คัดสินค้าตามรุ่นชิปเอง โดยแยก 5060 กับ 5060 Ti', () => {
  const products = ['RTX 5060 8GB', 'RTX 5060 Ti 16GB', 'Radeon RX 9060 XT', 'Ryzen 7 7800X3D']
    .map((name, id) => ({ id, name, sku: `X-${id}`, category: id < 3 ? 'gpu' : 'cpu' }));
  const ids = (text) => matchProducts(text, products).map((p) => p.id);
  assert.deepEqual(ids('การ์ดจอ RTX 5060 มีรุ่นไหนบ้าง'), [0]);
  assert.deepEqual(ids('rtx5060ti ราคาเท่าไหร่'), [1]);
  assert.deepEqual(ids('มี RX 9060 XT ไหม'), [2]);
  assert.deepEqual(ids('7800X3D ประกันกี่เดือน'), [3]);
  assert.deepEqual(ids('มีการ์ดจออะไรบ้าง'), [0, 1, 2]);
});
