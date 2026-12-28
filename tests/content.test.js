import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';

const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('ป้ายโปร เซตคอม และบทความ', async (t) => {
  const schema = `test_content_${Date.now()}`;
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
  const send = async (url, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method: body ? 'POST' : 'GET',
      headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    cookie = res.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
    const json = res.headers.get('content-type')?.includes('json');
    return { status: res.status, data: json ? await res.json() : null };
  };

  assert.equal((await send('/api/admin/tiles/1', { title: 'x', link: '/build' })).status, 401);
  assert.equal((await send('/api/login', { username: 'admin', password: 'test-password' })).status, 200);

  // ป้ายโปร: ลิงก์ออกนอกเว็บไม่ได้ แก้ข้อความแล้วรูปเดิมยังอยู่ คืนค่าอัตโนมัติได้
  assert.equal((await send('/api/admin/tiles/1', { title: 'x', link: '//evil.example' })).status, 400);
  assert.equal((await send('/api/admin/tiles/4', { title: 'x', link: '/build' })).status, 400);
  assert.equal((await send('/api/admin/tiles/1', { title: 'ดีล', link: '/build', image: PIXEL })).status, 200);
  await send('/api/admin/tiles/1', { title: 'ดีลใหม่', link: '/build' });
  let [tile] = (await send('/api/home')).data.tiles;
  assert.equal(tile.title, 'ดีลใหม่');
  assert.equal(tile.has_image, true);
  assert.equal((await send('/api/tile-images/1')).status, 200);
  await send('/api/admin/tiles/1', { title: 'ดีลใหม่', link: '/build', removeImage: true });
  [tile] = (await send('/api/home')).data.tiles;
  assert.equal(tile.has_image, false);
  await send('/api/admin/tiles/1/reset', {});
  assert.deepEqual((await send('/api/home')).data.tiles, []);

  // เซตคอม: ชิ้นส่วนต้องตรงช่อง ซ่อนแล้วหน้าร้านไม่เห็น
  const products = (await send('/api/admin/products')).data;
  const id = (category) => products.find((p) => p.category === category).id;
  assert.equal((await send('/api/admin/sets', { name: 'ผิดช่อง', parts: { cpu: id('gpu'), ram: id('ram') } })).status, 400);
  assert.equal((await send('/api/admin/sets', { name: 'ชุดเล็ก', parts: { cpu: id('cpu'), ram: id('ram') } })).status, 200);
  const [set] = (await send('/api/sets')).data;
  assert.deepEqual(set.parts, { cpu: id('cpu'), ram: id('ram') });
  await send(`/api/admin/sets/${set.id}`, { name: 'ชุดเล็ก', parts: set.parts, active: false });
  assert.deepEqual((await send('/api/sets')).data, []);

  // บทความ: ฉบับร่างไม่ออกหน้าร้าน
  assert.equal((await send('/api/admin/articles', { title: 'ร่าง', body: 'เนื้อหา', active: false })).status, 200);
  assert.deepEqual((await send('/api/articles')).data, []);
  const [draft] = (await send('/api/admin/articles')).data;
  assert.equal((await send(`/api/articles/${draft.id}`)).status, 404);
  await send(`/api/admin/articles/${draft.id}`, { title: 'จริง', body: 'เนื้อหา', image: PIXEL });
  assert.equal((await send(`/api/articles/${draft.id}`)).data.title, 'จริง');
  assert.equal((await send(`/api/article-images/${draft.id}`)).status, 200);
  assert.equal((await send(`/api/admin/articles/${draft.id}/delete`, {})).status, 200);
  assert.deepEqual((await send('/api/articles')).data, []);

  assert.equal('taxId' in (await send('/api/about')).data, false);
});
