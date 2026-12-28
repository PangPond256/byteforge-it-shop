import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';
import { warrantyUntil } from '../backend/services/claims.js';

test('วันหมดประกันสิ้นเดือน และเริ่มเมื่อคำสั่งซื้อสำเร็จเท่านั้น', () => {
  const order = { status: 'completed', shipped_at: new Date(2027, 0, 31) };
  assert.equal(warrantyUntil(order, 1).getDate(), 28);
  assert.equal(warrantyUntil({ ...order, status: 'shipped' }, 1), null);
  assert.equal(warrantyUntil(order, 0), null);
});

test('ค่าจัดส่ง รับที่ร้าน เลขพัสดุ ประกัน และเคลม', async (t) => {
  const schema = `test_service_${Date.now()}`;
  const setup = new pg.Client({ connectionString: config.connectionString });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  const { app, pool } = await createApp({ connectionString: config.connectionString, schema, seed: true, adminPassword: 'test-password' });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(async () => {
    server.close();
    await pool.end();
    await setup.query(`DROP SCHEMA ${schema} CASCADE`);
    await setup.end();
  });

  let cookie = '';
  const send = async (url, body, method = body ? 'POST' : 'GET', auth = true) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: { ...(auth && { cookie }), ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.getSetCookie()[0];
    if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json() };
  };
  assert.equal((await send('/api/login', { username: 'admin', password: 'test-password' })).status, 200);
  assert.equal((await send('/api/admin/shipping', { fee: 100 }, 'PUT', false)).status, 401);
  assert.equal((await send('/api/admin/claims', undefined, 'GET', false)).status, 401);

  const product = (await send('/api/products')).data.find((p) => p.sku === 'RAM-001');
  const base = { customer: 'ลูกค้า ทดสอบ', phone: '0890000002', address: 'ที่อยู่ทดสอบ', payment: 'cod', items: [{ id: product.id, qty: 1 }] };
  assert.equal((await send('/api/orders', { ...base, shipping: 'pickup' })).status, 400, 'ยังไม่เปิดรับที่ร้าน');
  assert.equal((await send('/api/admin/shipping', { fee: 100, pickup: true }, 'PUT')).status, 400, 'ต้องมีที่อยู่จุดรับ');
  await send('/api/admin/shipping', { fee: 100, freeOver: 4000, pickup: true, pickupAddress: 'หน้าร้านทดสอบ' }, 'PUT');
  assert.equal((await send('/api/admin/warranty', { category: 'ram', months: 12 })).status, 200);

  const delivered = (await send('/api/orders', base)).data;
  assert.equal(delivered.total, product.price + 100);
  assert.equal((await send('/api/orders', { ...base, items: [{ id: product.id, qty: 2 }] })).data.total, product.price * 2, 'ครบยอดส่งฟรี');
  assert.equal((await send('/api/orders', { ...base, address: '', shipping: 'pickup' })).data.total, product.price);

  const key = { code: delivered.code, phone: base.phone };
  let order = (await send('/api/track', key)).data;
  assert.equal(order.shipping_fee, 100);
  const item = order.items[0].id;
  const claim = { ...key, item, detail: 'เปิดไม่ติด' };
  assert.equal((await send('/api/track/claim', claim)).status, 409, 'คำสั่งซื้อยังไม่สำเร็จ');

  const saved = (await send('/api/admin/orders')).data.orders.find((o) => o.code === delivered.code);
  await send(`/api/admin/orders/${saved.id}/status`, { status: 'shipped', tracking: 'TH123' });
  await send(`/api/admin/orders/${saved.id}/status`, { status: 'completed' });
  // เปลี่ยนประกันภายหลังไม่กระทบคำสั่งซื้อเดิม
  await send('/api/admin/warranty', { category: 'ram', months: 0 });
  order = (await send('/api/track', key)).data;
  assert.equal(order.tracking, 'TH123');
  assert.equal(order.items[0].warranty_months, 12);
  assert.ok(new Date(order.items[0].warranty_until) > new Date());

  assert.equal((await send('/api/track/claim', { ...claim, phone: '0811111111' })).status, 404);
  const photo = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64');
  assert.equal((await send('/api/track/claim', { ...claim, photos: [btoa('<svg/>')] })).status, 400, 'ไม่ใช่รูป');
  assert.equal((await send('/api/track/claim', { ...claim, photos: Array(4).fill(photo) })).status, 400, 'เกิน 3 รูป');
  assert.equal((await send('/api/track/claim', { ...claim, photos: [photo, photo] })).data.items[0].claim.status, 'received');
  assert.equal((await send('/api/track/claim', claim)).status, 409, 'เคลมซ้ำ');
  assert.equal((await send('/api/admin/summary')).data.claims, 1);
  const [open] = (await send('/api/admin/claims')).data;
  assert.equal(open.photos.length, 2);
  const url = `http://127.0.0.1:${server.address().port}/api/admin/claim-photos/${open.photos[0]}`;
  assert.equal((await fetch(url)).status, 401, 'คนนอกดูรูปไม่ได้');
  assert.equal((await fetch(url, { headers: { cookie } })).headers.get('content-type'), 'image/png');
  assert.equal((await send(`/api/admin/claims/${open.id}`, { status: 'closed', note: 'เปลี่ยนตัวใหม่ให้' })).status, 200);
  assert.equal((await send(`/api/admin/claims/${open.id}`, { status: 'received' })).status, 409);
  assert.equal((await send('/api/track', key)).data.items[0].claim.note, 'เปลี่ยนตัวใหม่ให้');
});
