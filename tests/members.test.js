import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { cartWarning, referred, resolveCart } from '../backend/ai/cart.js';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';
import { bahtText } from '../shared/bahtText.js';

test('สมาชิก พักเงิน โปรโมชัน และ AI ใส่ตะกร้า', async (t) => {
  const schema = `test_members_${Date.now()}`;
  const setup = new pg.Client({ connectionString: config.connectionString });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  let modelCalls = 0;
  const ai = { async *chat() { modelCalls++; yield 'ตอบ'; } };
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

  // ผู้ใช้หนึ่งคน = คุกกี้หนึ่งชุด
  const browser = () => {
    const jar = new Map();
    const send = async (url, body, method = body ? 'POST' : 'GET') => {
      const res = await fetch(base + url, {
        method,
        headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
      });
      for (const line of res.headers.getSetCookie()) {
        const [name, value] = line.split(';')[0].split('=');
        jar.set(name, value);
      }
      const type = res.headers.get('content-type') || '';
      let data = null;
      if (type.includes('ndjson')) data = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
      else if (type.includes('json')) data = await res.json();
      return { status: res.status, data, type };
    };
    return send;
  };
  const member = browser();
  const other = browser();
  const admin = browser();

  // สมาชิก
  const account = { username: 'somchai01', phone: '0890000001', name: 'สมาชิก ทดสอบ', address: 'ที่อยู่ทดสอบ', password: 'long-password' };
  assert.equal((await member('/api/account/register', { ...account, password: 'short' })).status, 400);
  assert.equal((await member('/api/account/register', account)).status, 200);
  assert.equal((await other('/api/account/register', account)).status, 409);
  // ชื่อผู้ใช้ซ้ำไม่สนตัวพิมพ์ เบอร์ซ้ำก็ไม่ได้ และชื่อผู้ใช้ห้ามเป็นตัวเลขล้วน
  assert.equal((await other('/api/account/register', { username: 'SomChai01', password: 'long-password' })).status, 409);
  assert.equal((await other('/api/account/register', { ...account, username: 'another1' })).status, 409);
  assert.equal((await other('/api/account/register', { username: '0890000009', password: 'long-password' })).status, 400);
  // สมัครด้วยชื่อผู้ใช้กับรหัสผ่านอย่างเดียวได้ แล้วเข้าสู่ระบบด้วยชื่อผู้ใช้
  const plain = browser();
  assert.equal((await plain('/api/account/register', { username: 'plainuser', password: 'long-password' })).status, 200);
  await plain('/api/account/logout', {});
  const back = await plain('/api/account/login', { username: 'PlainUser', password: 'long-password' });
  assert.equal(back.status, 200);
  assert.deepEqual([back.data.customer.username, back.data.customer.phone], ['plainuser', '']);
  await plain('/api/account/logout', {});
  assert.equal((await member('/api/account/me')).data.customer.name, account.name);
  assert.equal((await other('/api/account/me')).data.customer, null);
  assert.equal((await other('/api/account/orders')).status, 401);
  assert.equal((await other('/api/account/login', { phone: account.phone, password: 'wrong-password' })).status, 401);
  assert.equal((await member('/api/account/password', { current: 'nope', password: 'another-password' })).status, 403);

  // ราคาโปรโมชันใช้ทั้งหน้าร้านและตอนคิดเงิน
  assert.equal((await admin('/api/login', { username: 'admin', password: 'test-password' })).status, 200);
  const gpu = (await admin('/api/admin/products')).data.find((p) => p.sku === 'GPU-001');
  assert.equal((await admin(`/api/admin/products/${gpu.id}`, { ...gpu, sale_price: gpu.price }, 'PUT')).status, 400);
  assert.equal((await admin(`/api/admin/products/${gpu.id}`, { ...gpu, sale_price: 9900 }, 'PUT')).status, 200);
  const shown = (await member('/api/products')).data.find((p) => p.id === gpu.id);
  assert.deepEqual([shown.price, shown.list_price], [9900, gpu.price]);

  const form = { customer: account.name, phone: account.phone, address: account.address, payment: 'transfer' };
  const order = (await member('/api/orders', { ...form, items: [{ id: gpu.id, qty: 1 }] })).data;
  assert.equal(order.total, 9900);
  assert.equal((await member('/api/account/orders')).data[0].code, order.code);

  // พักเงิน: สลิป -> ร้านรับเงิน -> ส่ง -> ลูกค้ายืนยัน จึงนับเป็นยอดขาย
  const key = { code: order.code, phone: account.phone };
  const slip = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64');
  assert.equal((await member('/api/track/slip', { ...key, phone: '0811111111', data: slip })).status, 404);
  assert.equal((await member('/api/track/slip', { ...key, data: btoa('<svg/>') })).status, 400);
  assert.equal((await member('/api/track/slip', { ...key, data: slip })).data.has_slip, true);
  assert.equal((await member('/api/track/confirm', key)).status, 409, 'ยังไม่จัดส่ง');

  const saved = (await admin('/api/admin/orders')).data.orders.find((o) => o.code === order.code);
  const setStatus = (status) => admin(`/api/admin/orders/${saved.id}/status`, { status });
  assert.equal((await admin(`/api/admin/orders/${saved.id}/slip`)).type, 'image/png');
  assert.equal((await member(`/api/admin/orders/${saved.id}/slip`)).status, 401);
  const summary = async () => (await admin('/api/admin/summary')).data;
  assert.equal((await setStatus('paid')).status, 200);
  assert.deepEqual([(await summary()).held, (await summary()).sales], [9900, 0]);

  // ใบเสร็จ: ต้องรู้เลขกับเบอร์ ที่อยู่เห็นเฉพาะเจ้าของบัญชี และเลขที่ไม่เปลี่ยน
  const receipt = (await member('/api/track/receipt', key)).data;
  assert.match(receipt.number, /^RC\d{4}-\d{6}$/);
  assert.deepEqual([receipt.total, receipt.buyer.address, receipt.items.length], [9900, account.address, 1]);
  const guest = (await other('/api/track/receipt', key)).data;
  assert.deepEqual([guest.number, guest.buyer.address], [receipt.number, '']);
  assert.equal((await other('/api/track/receipt', { ...key, phone: '0811111111' })).status, 404);
  assert.equal((await member(`/api/admin/orders/${saved.id}/receipt`)).status, 401);
  assert.equal((await admin(`/api/admin/orders/${saved.id}/receipt`)).data.number, receipt.number);
  assert.equal((await setStatus('shipped')).status, 200);
  assert.equal((await setStatus('completed')).status, 409, 'ร้านปล่อยเงินเองก่อน 7 วันไม่ได้');
  assert.equal((await member('/api/track/problem', { ...key, problem: 'กล่องบุบ' })).data.status, 'disputed');
  assert.equal((await summary()).disputed, 1);
  assert.equal((await member('/api/track/confirm', key)).data.status, 'completed');
  assert.deepEqual([(await summary()).held, (await summary()).sales], [0, 9900]);

  // คืนเงินกรณีมีปัญหา: ไม่คืนสต็อกจนกว่าจะได้ของกลับมา
  const second = (await member('/api/orders', { ...form, items: [{ id: gpu.id, qty: 1 }] })).data;
  const row = (await admin('/api/admin/orders')).data.orders.find((o) => o.code === second.code);
  const move = (status) => admin(`/api/admin/orders/${row.id}/status`, { status });
  await move('paid');
  await move('shipped');
  await member('/api/track/problem', { code: second.code, phone: account.phone, problem: 'เปิดไม่ติด' });
  const stock = async () => (await member('/api/products')).data.find((p) => p.id === gpu.id).stock;
  const before = await stock();
  assert.equal((await move('cancelled')).status, 200);
  assert.equal(await stock(), before);
  assert.equal((await member('/api/track/receipt', { code: second.code, phone: account.phone })).status, 409, 'คืนเงินแล้วไม่มีใบเสร็จ');

  // ลืมรหัสผ่าน: คำตอบเหมือนกันไม่ว่ามีบัญชีหรือไม่ และแจ้งเตือนครั้งเดียว
  const lost = browser();
  assert.deepEqual((await lost('/api/account/forgot', { username: 'nobody99' })).data, { ok: true });
  assert.deepEqual((await lost('/api/account/forgot', { username: 'SomChai01' })).data, { ok: true });
  await lost('/api/account/forgot', { username: account.phone });
  assert.equal((await summary()).resets, 1);
  assert.equal((await admin('/api/admin/notifications')).data.items.filter((e) => e.kind === 'reset_request').length, 1);
  const row1 = (await admin('/api/admin/members')).data.find((m) => m.username === account.username);
  assert.equal((await member(`/api/admin/members/${row1.id}/temp-password`, {})).status, 401);
  const temp = (await admin(`/api/admin/members/${row1.id}/temp-password`, {})).data.password;
  assert.equal((await summary()).resets, 0);
  assert.equal((await member('/api/account/orders')).status, 401, 'เซสชันเดิมถูกยกเลิก');
  assert.equal((await lost('/api/account/login', { username: account.username, password: account.password })).status, 401);
  assert.equal((await lost('/api/account/login', { username: account.username, password: temp })).data.customer.mustChange, true);
  assert.equal((await lost('/api/account/orders')).status, 403);
  assert.equal((await lost('/api/account/password', { password: temp })).status, 400);
  assert.equal((await lost('/api/account/password', { password: 'brand-new-password' })).status, 200);
  assert.equal((await lost('/api/account/orders')).status, 200);
  assert.equal((await member('/api/account/login', { username: account.username, password: temp })).status, 401);

  // รหัสชั่วคราวหมดอายุ
  const expired = (await admin(`/api/admin/members/${row1.id}/temp-password`, {})).data.password;
  await setup.query(`UPDATE ${schema}.customers SET temp_password_expires = now() - interval '1 minute' WHERE id = $1`, [row1.id]);
  assert.equal((await lost('/api/account/login', { username: account.username, password: expired })).status, 401);
  assert.equal((await member('/api/account/login', { username: account.username, password: expired })).status, 401);
  const again1 = (await admin(`/api/admin/members/${row1.id}/temp-password`, {})).data.password;
  assert.equal((await member('/api/account/login', { username: account.username, password: again1 })).status, 200);
  assert.equal((await member('/api/account/password', { password: account.password })).status, 200);
  assert.equal((await summary()).held, 0);
  assert.deepEqual((await summary()).mismatches, []);

  // แบนเนอร์: ลิงก์ออกนอกเว็บไม่ได้
  assert.equal((await member('/api/home')).data.banners.length, 2);
  assert.equal((await admin('/api/admin/banners', { title: 'x', link: '//evil.example' })).status, 400);
  assert.equal((await admin('/api/admin/banners', { title: 'โปรใหม่', link: '/build' })).status, 200);
  assert.equal((await member('/api/home')).data.banners[0].title, 'โปรใหม่');

  // รูปสไลด์ ลำดับ และการซ่อน
  const png = Buffer.from('89504e470d0a1a0a0000', 'hex').toString('base64');
  assert.equal((await admin('/api/admin/banners', { title: 'มีรูป', image: Buffer.from('nope').toString('base64') })).status, 400);
  assert.equal((await admin('/api/admin/banners', { title: 'มีรูป', image: png, show_text: false })).status, 200);
  let slides = (await member('/api/home')).data.banners;
  assert.deepEqual([slides[0].title, slides[0].has_image, slides[0].show_text], ['มีรูป', true, false]);
  const imageUrl = `/api/banner-images/${slides[0].id}`;
  assert.equal((await member(imageUrl)).type, 'image/png');
  assert.equal((await admin(`/api/admin/banners/${slides[0].id}/move`, { dir: 1 })).status, 200);
  slides = (await member('/api/home')).data.banners;
  assert.deepEqual(slides.slice(0, 2).map((b) => b.title), ['โปรใหม่', 'มีรูป']);
  assert.equal((await admin(`/api/admin/banners/${slides[1].id}/toggle`, {})).status, 200);
  assert.equal((await member(imageUrl)).status, 404);
  assert.equal((await member(`/api/admin/banners/${slides[1].id}/image`)).status, 401);
  assert.equal((await admin(`/api/admin/banners/${slides[1].id}/image`)).type, 'image/png');

  // แชต: คำสั่งใส่ตะกร้าไม่เรียกโมเดล
  const added = (await member('/api/chat', { message: 'ใส่ Nova 4060 ลงตะกร้า 2 ชิ้น' })).data;
  assert.deepEqual(added.find((e) => e.type === 'add'), { type: 'add', ids: [gpu.id], qty: 2 });
  assert.equal(modelCalls, 0);
  const again = (await member('/api/chat', { message: 'เอาตัวนี้ใส่ตะกร้าอีก' })).data;
  assert.deepEqual(again.find((e) => e.type === 'add').ids, [gpu.id], 'อ้างถึงสินค้าก่อนหน้าได้');
  await member('/api/chat', { message: 'ตะกร้าใช้ยังไง' });
  assert.equal(modelCalls, 1);

  // ออกจากระบบแล้วเซสชันใช้ไม่ได้
  await member('/api/account/logout', {});
  assert.equal((await member('/api/account/orders')).status, 401);
});

test('ตัวเลขเป็นตัวหนังสือบนใบเสร็จ', () => {
  const cases = { 0: 'ศูนย์', 1: 'หนึ่ง', 11: 'สิบเอ็ด', 21: 'ยี่สิบเอ็ด', 101: 'หนึ่งร้อยเอ็ด', 9900: 'เก้าพันเก้าร้อย',
    1000001: 'หนึ่งล้านเอ็ด', 2500000: 'สองล้านห้าแสน' };
  for (const [n, words] of Object.entries(cases)) assert.equal(bahtText(Number(n)), `${words}บาทถ้วน`);
});

test('ตีความคำสั่งใส่ตะกร้า', () => {
  const p = (id, category, name, price, extra = {}) =>
    ({ id, category, name, sku: `S-${id}`, price, stock: 5, socket: '', ram_type: '', watts: 0, ...extra });
  const list = [p(1, 'gpu', 'Nova 4060 8GB', 11900), p(2, 'gpu', 'Nova 4080 16GB', 36900),
    p(3, 'ram', 'Kite 16GB DDR5-6000', 2190), p(4, 'ram', 'Kite 16GB DDR4-3200', 1290),
    p(5, 'gear', 'Tap Keyboard', 1290, { stock: 0 })];
  const ids = (message, last) => resolveCart(list, message, last)?.items?.map((x) => x.id);

  assert.deepEqual(ids('add the 4080 to my cart'), [2]);
  assert.deepEqual(ids('เพิ่มการ์ดจอถูกสุดลงตะกร้า'), [1]);
  assert.deepEqual(ids('หยิบแรม ddr4 ใส่ตะกร้าให้หน่อย'), [4]);
  assert.deepEqual(ids('เพิ่มการ์ดจอถูกที่สุดกับแรม ddr5 ลงตะกร้าให้หน่อย'), [3, 1]);
  assert.deepEqual(ids('ใส่ตะกร้าให้เลย', [2]), [2]);
  assert.deepEqual(ids('เอาตัวถูกสุดใส่ตะกร้า', [1, 2]), [1]);
  assert.deepEqual(ids('add all of them to cart', [1, 4]), [1, 4]);
  assert.ok(resolveCart(list, 'เพิ่มการ์ดจอลงตะกร้า').ask.length === 2, 'หลายรุ่นต้องถาม');
  assert.ok(resolveCart(list, 'ใส่ตะกร้าให้หน่อย').ask);
  assert.deepEqual(ids('เพิ่มตามนี้เลยครับ', [1, 2]), [1, 2]);
  assert.equal(resolveCart(list, 'ไม่ต้องเพิ่มตามนี้', [1, 2]), null);
  const history = [{ role: 'assistant', content: `แนะนำ ${list[1].name} (${list[1].sku})`, cards: [] }];
  assert.deepEqual(referred(list, history), [list[1].id]);
  assert.ok(cartWarning('รับทราบครับ เพิ่มรายการสินค้าตามคำสั่งดังนี้ครับ', 'th'));
  assert.equal(cartWarning('การ์ดจอรุ่นนี้เล่นเกมได้ดีครับ', 'th'), '');
  for (const message of ['ไม่ต้องใส่ตะกร้านะ', 'ใส่ตะกร้ายังไง', 'ขอดูตะกร้าหน่อย', 'how do I add to cart?', 'มีการ์ดจออะไรบ้าง']) {
    assert.equal(resolveCart(list, message, [1]), null, message);
  }
});

test('ชิ้นส่วนที่แนะนำให้ใช้คู่กันต้องเข้ากันได้จริง', async () => {
  const { companions } = await import('../shared/pcBuilder.js');
  const part = (id, category, extra) => ({ id, category, stock: 1, ...extra });
  const cpu = part(1, 'cpu', { socket: 'V1' });
  const boards = [part(2, 'mainboard', { socket: 'V1', ram_type: 'DDR5' }), part(3, 'mainboard', { socket: 'I2', ram_type: 'DDR4' }),
    part(4, 'mainboard', { socket: 'V1', ram_type: 'DDR5', stock: 0 })];
  assert.deepEqual(companions(cpu, boards).map((g) => g.items.map((p) => p.id)), [[2]]);
  assert.deepEqual(companions(part(5, 'gear', {}), boards), []);
});
