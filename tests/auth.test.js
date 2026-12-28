import test from 'node:test';
import assert from 'node:assert';
import pg from 'pg';
import { createApp } from '../backend/app.js';
import { config } from '../backend/config.js';

test('ล็อกอินบัญชีตัวเองแล้วต้องไม่ล้างตัวนับการเดารหัสบัญชีอื่น', async (t) => {
  const schema = `test_auth_${Date.now()}`;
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

  const post = async (path, body) => (await fetch(`http://127.0.0.1:${server.address().port}/api/account/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })).status;
  for (const username of ['victim', 'attacker']) await post('register', { username, password: 'test-password' });
  const guess = () => post('login', { username: 'victim', password: 'wrong-password' });

  for (let i = 0; i < 9; i++) assert.equal(await guess(), 401);
  assert.equal(await post('login', { username: 'attacker', password: 'test-password' }), 200);
  assert.equal(await guess(), 401);
  assert.equal(await guess(), 429);
  // บัญชีอื่นยังเข้าได้ตามปกติ
  assert.equal(await post('login', { username: 'attacker', password: 'test-password' }), 200);
});
