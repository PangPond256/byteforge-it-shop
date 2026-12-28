import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';
import { checkBuild, recommend } from '../shared/pcBuilder.js';

const { connectionString } = config;

test('สั่งซื้อ สต็อก และหลังบ้าน (PostgreSQL จริง)', async (t) => {
  // ใช้ schema แยก ไม่แตะข้อมูลร้าน
  const schema = `test_${Date.now()}`;
  const setup = new pg.Client({ connectionString });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  // AI จำลอง: เก็บข้อความที่ส่งไปไว้ตรวจ (ไม่เรียกโมเดลจริง)
  const sent = [];
  const ai = { async *chat(messages) { sent.push(messages); yield 'ตอบ'; yield 'แล้ว'; } };
  const { app, pool } = await createApp({ connectionString, schema, seed: true, adminPassword: 'test-password', ai });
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
      method,
      headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    if (res.headers.get('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return { status: res.status, data: await res.json() };
  };
  const stockOf = async (id) => (await call('/api/products')).data.find((p) => p.id === id).stock;
  const form = { customer: 'ZZCUSTOMER', phone: '0800000000', address: 'ZZADDRESS', payment: 'cod' };

  assert.equal((await call('/api/admin/orders')).status, 401);

  const before = await stockOf(1);
  const order = await call('/api/orders', { ...form, items: [{ id: 1, qty: 2, price: 1 }] });
  assert.equal(order.status, 200);
  assert.equal(order.data.total, 9980, 'ต้องใช้ราคาจากฐานข้อมูล');
  assert.equal(await stockOf(1), before - 2);

  // สั่งเกินสต็อก: ต้องไม่ตัดอะไรเลย
  const tooMany = await call('/api/orders', { ...form, items: [{ id: 2, qty: 1 }, { id: 1, qty: 99 }] });
  assert.equal(tooMany.status, 409);
  assert.equal(await stockOf(2), 8);

  // สินค้าเหลือ 2 ชิ้น สั่งพร้อมกัน 6 คน ต้องสำเร็จแค่ 2
  const race = await Promise.all(
    Array.from({ length: 6 }, () => call('/api/orders', { ...form, items: [{ id: 9, qty: 1 }] })));
  assert.equal(race.filter((r) => r.status === 200).length, 2);
  assert.equal(await stockOf(9), 0);

  assert.equal((await call('/api/track', { code: order.data.code, phone: '0811111111' })).status, 404);
  assert.equal((await call('/api/track', { code: order.data.code, phone: form.phone })).status, 200);
  assert.equal((await call('/api/login', { username: 'admin', password: 'wrong' })).status, 401);
  assert.equal((await call('/api/login', { username: 'admin', password: 'test-password' })).status, 200);

  const saved = (await call('/api/admin/orders')).data.orders.find((o) => o.code === order.data.code);
  const setStatus = (status) => call(`/api/admin/orders/${saved.id}/status`, { status });
  assert.equal((await setStatus('completed')).status, 409);
  assert.equal((await setStatus('cancelled')).status, 200);
  assert.equal((await setStatus('cancelled')).status, 409, 'ยกเลิกซ้ำไม่ได้');
  assert.equal(await stockOf(1), before);

  const product = { sku: 'NEW-1', name: 'ใหม่', category: 'gear', price: 100, stock: 3 };
  const created = await call('/api/admin/products', product);
  assert.equal(await stockOf(created.data.id), 3);
  assert.equal((await call('/api/admin/products', product)).status, 409);
  const adjust = (change) => call(`/api/admin/products/${created.data.id}/stock`, { change, reason: 'ทดสอบ' });
  assert.equal((await adjust(-4)).status, 409);
  assert.equal((await adjust(2)).status, 200);
  assert.equal(await stockOf(created.data.id), 5);
  assert.equal((await call('/api/admin/moves')).status, 200);

  // รายละเอียด สเปค และรูป ที่บันทึกหลังบ้านต้องแสดงหน้าร้าน
  const id = created.data.id;
  const detail = { ...product, description: 'คำอธิบายทดสอบ', specs: [['สี', 'ดำ']] };
  assert.equal((await call(`/api/admin/products/${id}`, detail, 'PUT')).status, 200);
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64');
  assert.equal((await call(`/api/admin/products/${id}/images`, { data: png })).status, 200);
  assert.equal((await call(`/api/admin/products/${id}/images`, { data: btoa('<svg/>') })).status, 400);
  const big = Buffer.concat([Buffer.from(png, 'base64'), Buffer.alloc(200_000)]).toString('base64');
  assert.equal((await call(`/api/admin/products/${id}/images`, { data: big })).status, 200);
  const shown = (await call('/api/products')).data.find((p) => p.id === id);
  assert.deepEqual([shown.description, shown.specs, shown.images.length], ['คำอธิบายทดสอบ', [['สี', 'ดำ']], 2]);
  const image = await fetch(`${base}/api/images/${shown.images[0]}`);
  assert.equal(image.headers.get('content-type'), 'image/png');

  // ยอดขาย: โอนนับเมื่อชำระ, ปลายทางนับเมื่อสำเร็จ
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
  const sales = async () => (await call(`/api/admin/sales?from=${today}&to=${today}`)).data;
  assert.equal((await sales()).records.length, 0);
  const cod = (await call('/api/admin/orders')).data.orders.find((o) => o.status === 'pending');
  const move = (status) => call(`/api/admin/orders/${cod.id}/status`, { status });
  assert.equal((await move('paid')).status, 409);
  assert.equal((await move('shipped')).status, 200);
  assert.equal((await sales()).records.length, 0);
  assert.equal((await move('completed')).status, 200);
  const report = await sales();
  assert.equal(report.records.length, 1);
  assert.equal(report.days[0].revenue, cod.total);
  assert.equal((await call('/api/admin/sales?from=x&to=y')).status, 400);

  // ตรวจนับคลัง: นับรวมของที่จองรอส่ง และกดซ้ำไม่ปรับซ้ำ
  const row = (await call('/api/admin/stock-sheet')).data.find((p) => p.sku === 'GPU-002');
  assert.deepEqual([row.stock, row.reserved], [0, 1]);
  const count = { items: [{ id: row.id, expected: 1, counted: 4 }] };
  assert.equal((await call('/api/admin/stock-count', count)).status, 200);
  assert.equal(await stockOf(row.id), 3);
  assert.equal((await call('/api/admin/stock-count', count)).status, 409);
  assert.deepEqual((await call('/api/admin/summary')).data.mismatches, []);

  // AI: ลูกค้าเห็นสินค้าเปิดขายครบทุกตัว, จำบทสนทนา, ฝั่งแอดมินไม่ส่งข้อมูลส่วนตัว
  await call(`/api/admin/products/${id}`, { ...detail, sku: 'HIDDEN-1', active: false }, 'PUT');
  const jar = {};
  const talk = async (url, message, lang = 'th') => {
    const res = await fetch(base + url, {
      method: 'POST',
      headers: { cookie: [cookie, jar[url]].filter(Boolean).join('; '), 'Content-Type': 'application/json', 'X-Lang': lang },
      body: JSON.stringify({ message }),
    });
    if (res.headers.get('set-cookie')) jar[url] = res.headers.get('set-cookie').split(';')[0];
    return (await res.text()).trim().split('\n').map((line) => JSON.parse(line));
  };
  const history = async (url) => (await fetch(base + url, { headers: { cookie: [cookie, jar[url]].join('; ') } })).json();

  const first = await talk('/api/chat', 'มีการ์ดจอรุ่นไหนบ้าง ผมชื่อสมชาย');
  assert.deepEqual(first.map((e) => e.type), ['cards', 'text', 'text', 'done']);
  const shop = (await call('/api/products')).data;
  const gpus = shop.filter((p) => p.category === 'gpu').map((p) => p.id);
  assert.deepEqual(first[0].cards, gpus, 'การ์ดต้องครบทุกรุ่นในหมวด');
  const system = () => sent.at(-1)[0].content;
  for (const p of shop) assert.ok(system().includes(p.sku), p.sku);
  assert.ok(!system().includes('HIDDEN-1'));

  await talk('/api/chat', 'Which one is cheaper?');
  assert.ok(system().includes('ONLY in English'));
  assert.deepEqual(sent.at(-1).slice(1).map((m) => m.role), ['user', 'assistant', 'user']);
  assert.ok(sent.at(-1)[1].content.includes('สมชาย'), 'ต้องจำข้อความก่อนหน้า');
  assert.equal((await history('/api/chat')).length, 4);

  const build = await talk('/api/chat', 'งบ 30,000 จัดคอมเล่นเกมให้หน่อย');
  const chosen = build[0].cards.map((i) => shop.find((p) => p.id === i));
  assert.ok(chosen.reduce((sum, p) => sum + p.price, 0) <= 30000);
  assert.deepEqual(checkBuild(Object.fromEntries(chosen.map((p) => [p.category, p]))), []);

  // ประวัติยาวมาก: ข้อความแรกต้องยังอยู่ในความจำ
  for (let i = 0; i < 5; i++) await talk('/api/chat', 'แรม '.repeat(240));
  for (let i = 0; i < 3; i++) await talk('/api/chat', 'เคส '.repeat(240));
  assert.ok(system().includes('สมชาย'));

  await fetch(`${base}/api/chat/reset`, {
    method: 'POST', headers: { cookie: jar['/api/chat'], 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal((await history('/api/chat')).length, 0);

  assert.equal((await talk('/api/admin/chat', 'สรุปยอดขาย')).at(-1).type, 'done');
  assert.ok(system().includes('HIDDEN-1'));
  for (const secret of [form.phone, form.address, form.customer]) assert.ok(!system().includes(secret));

  // ข้อความผิดพลาดตามภาษาที่เลือก
  const english = await fetch(`${base}/api/track`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Lang': 'en' }, body: '{}',
  });
  assert.equal((await english.json()).error, 'Order not found');

  // ตัวช่วยจัดสเปค ต้องได้ชุดที่เข้ากันได้และไม่เกินงบ
  const stockList = (await call('/api/products')).data;
  for (const use of ['office', 'gaming', 'creator']) {
    const r = recommend(stockList, use, 60000);
    assert.ok(r.total <= 60000, use);
    assert.deepEqual(checkBuild(r.parts), [], use);
    assert.ok(r.parts.gpu || r.parts.cpu.igpu, use);
  }
  assert.match(recommend(stockList, 'gaming', 1000).error, /งบไม่พอ/);
});
