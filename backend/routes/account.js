// สมาชิก: สมัคร เข้าสู่ระบบ ลืมรหัสผ่าน ข้อมูลจัดส่ง และประวัติคำสั่งซื้อ
import { Router } from 'express';
import { fail } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { createRateLimiter } from '../lib/rateLimit.js';
import { integer, phoneNumber, text } from '../lib/validate.js';
import { customerInbox, logEvent } from '../services/events.js';
import { publicOrder, withItems } from '../services/orders.js';

const profile = (c) => ({ username: c.username ?? '', name: c.name, phone: c.phone ?? '', address: c.address,
  mustChange: c.must_change_password });

// ช่องเดียวรับได้ทั้งชื่อผู้ใช้และเบอร์โทร (บัญชีที่สมัครก่อนมีชื่อผู้ใช้)
const findByLogin = (db, login) => db.get('SELECT * FROM customers WHERE lower(username) = lower($1) OR phone = $1', [login]);

function newPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 100) {
    fail(400, 'รหัสผ่านต้องยาว 8 ตัวอักษรขึ้นไป', 'The password needs at least 8 characters');
  }
  return value;
}

const address = (value) => String(value ?? '').trim().slice(0, 500);
const optionalName = (value) => String(value ?? '').trim().slice(0, 100);
const optionalPhone = (value) => (String(value ?? '').trim() ? phoneNumber(value) : null);

// ต้องขึ้นต้นด้วยตัวอักษร จะได้ไม่ซ้ำรูปแบบกับเบอร์โทรของบัญชีเดิม
function newUsername(value) {
  const name = String(value ?? '').trim();
  if (!/^[A-Za-z][A-Za-z0-9_.]{3,29}$/.test(name)) {
    fail(400, 'ชื่อผู้ใช้ต้องมี 4-30 ตัว ใช้ a-z 0-9 _ . และขึ้นต้นด้วยตัวอักษร', 'Username: 4-30 characters (a-z, 0-9, _ .), starting with a letter');
  }
  return name;
}

export function accountRouter(db, members) {
  const router = Router();
  // ผิดได้ 10 ครั้งต่อบัญชี (เข้าสำเร็จจึงล้างเฉพาะบัญชีนั้น) และมีเพดานรวมต่อเครื่องที่ล้างไม่ได้
  // ไม่อย่างนั้นคนเดารหัสจะใช้บัญชีตัวเองล้างตัวนับแล้วเดาบัญชีคนอื่นต่อได้
  const logins = createRateLimiter(10, 15 * 60 * 1000);
  const attempts = createRateLimiter(60, 15 * 60 * 1000);
  const signups = createRateLimiter(10, 60 * 60 * 1000);
  const forgets = createRateLimiter(5, 60 * 60 * 1000);

  router.get('/me', async (req, res) => {
    const customer = await members.current(req);
    res.json({ customer: customer ? profile(customer) : null });
  });

  router.post('/register', async (req, res) => {
    if (!signups.hit(req.ip)) fail(429, 'สมัครบ่อยเกินไป กรุณารอสักครู่', 'Too many sign-ups; please wait');
    const username = newUsername(req.body.username);
    const values = [username, optionalPhone(req.body.phone), optionalName(req.body.name),
      address(req.body.address), hashPassword(newPassword(req.body.password))];
    const customer = await db.get(`INSERT INTO customers (username, phone, name, address, password)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING *`, values);
    if (!customer) {
      const taken = await db.get('SELECT 1 FROM customers WHERE lower(username) = lower($1)', [username]);
      if (taken) fail(409, 'ชื่อผู้ใช้นี้มีคนใช้แล้ว', 'This username is taken');
      fail(409, 'เบอร์นี้สมัครสมาชิกแล้ว', 'This phone number already has an account');
    }
    await members.start(res, customer.id);
    res.json({ customer: profile(customer) });
  });

  router.post('/login', async (req, res) => {
    const login = String(req.body.username ?? req.body.phone ?? '').trim();
    const customer = await findByLogin(db, login);
    const key = `${req.ip}|${customer?.id ?? login.toLowerCase()}`;
    if (!attempts.hit(req.ip) || !logins.hit(key)) fail(429, 'ลองผิดหลายครั้ง กรุณารอ 15 นาที', 'Too many attempts; wait 15 minutes');
    if (!customer || !verifyPassword(String(req.body.password ?? ''), customer.password)) {
      fail(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'Wrong username or password');
    }
    if (customer.must_change_password && customer.temp_password_expires < new Date()) {
      fail(401, 'รหัสผ่านชั่วคราวหมดอายุแล้ว กรุณาขอใหม่จากร้าน', 'This temporary password has expired; ask the shop for a new one');
    }
    logins.reset(key);
    // จำรหัสได้แล้ว ไม่ต้องให้ร้านออกรหัสชั่วคราว
    await db.pool.query('UPDATE customers SET reset_requested_at = NULL WHERE id = $1', [customer.id]);
    await members.start(res, customer.id);
    res.json({ customer: profile(customer) });
  });

  // ตอบเหมือนกันเสมอ ไม่บอกว่ามีบัญชีนี้หรือไม่ ร้านเป็นผู้ยืนยันตัวตนก่อนออกรหัสใหม่
  router.post('/forgot', async (req, res) => {
    if (!forgets.hit(req.ip)) fail(429, 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่', 'Too many requests; please wait');
    const customer = await findByLogin(db, text(req.body.username, ['ชื่อผู้ใช้', 'username'], 100));
    if (customer) {
      // แจ้งเตือนผู้ดูแลครั้งเดียวต่อคำขอที่ยังค้าง
      const fresh = await db.get(`UPDATE customers SET reset_requested_at = now()
        WHERE id = $1 AND reset_requested_at IS NULL RETURNING id`, [customer.id]);
      if (fresh) {
        await logEvent(db.pool, { kind: 'reset_request', actor: 'customer', ref: customer.username || customer.phone, customerId: customer.id, to: 'admin' });
      }
    }
    res.json({ ok: true });
  });

  router.post('/logout', async (req, res) => {
    await members.end(req, res);
    res.json({ ok: true });
  });

  router.put('/profile', members.require, async (req, res) => {
    // ไม่ส่งเบอร์มา = ใช้เบอร์เดิม ลบเบอร์ได้เฉพาะบัญชีที่มีชื่อผู้ใช้ (ไม่งั้นจะเข้าสู่ระบบไม่ได้)
    const phone = req.body.phone === undefined ? req.customer.phone : optionalPhone(req.body.phone);
    if (!phone && !req.customer.username) fail(400, 'บัญชีนี้ใช้เบอร์โทรเข้าสู่ระบบ จึงต้องมีเบอร์', 'This account signs in with its phone number, so it is required');
    if (phone && await db.get('SELECT 1 FROM customers WHERE phone = $1 AND id <> $2', [phone, req.customer.id])) {
      fail(409, 'เบอร์นี้มีบัญชีอื่นใช้แล้ว', 'Another account already uses this phone number');
    }
    const customer = await db.get('UPDATE customers SET name = $1, address = $2, phone = $3 WHERE id = $4 RETURNING *',
      [text(req.body.name, ['ชื่อ', 'name'], 100), address(req.body.address), phone, req.customer.id]);
    res.json({ customer: profile(customer) });
  });

  router.post('/password', members.signedIn, async (req, res) => {
    const { must_change_password: forced, password: stored } = req.customer;
    // เพิ่งเข้าด้วยรหัสชั่วคราว ไม่ต้องกรอกซ้ำ แต่ห้ามตั้งเป็นรหัสเดิม
    if (!forced) {
      const key = `${req.ip}|${req.customer.id}`;
      if (!logins.hit(key)) fail(429, 'ลองผิดหลายครั้ง กรุณารอ 15 นาที', 'Too many attempts; wait 15 minutes');
      if (!verifyPassword(String(req.body.current ?? ''), stored)) fail(403, 'รหัสผ่านเดิมไม่ถูกต้อง', 'The current password is wrong');
      logins.reset(key);
    }
    const password = newPassword(req.body.password);
    if (forced && verifyPassword(password, stored)) fail(400, 'กรุณาตั้งรหัสใหม่ที่ไม่ใช่รหัสชั่วคราว', 'Choose a password other than the temporary one');
    await db.pool.query(`UPDATE customers SET password = $1, must_change_password = FALSE,
      temp_password_expires = NULL, reset_requested_at = NULL WHERE id = $2`, [hashPassword(password), req.customer.id]);
    // ออกจากระบบทุกเครื่องอื่น
    await db.pool.query('DELETE FROM customer_sessions WHERE customer_id = $1', [req.customer.id]);
    await members.start(res, req.customer.id);
    res.json({ ok: true });
  });

  router.get('/notifications', members.require, async (req, res) => {
    res.json(await customerInbox(db, req.customer));
  });

  router.post('/notifications/seen', members.require, async (req, res) => {
    await db.pool.query('UPDATE customers SET seen_event = GREATEST(seen_event, $1) WHERE id = $2',
      [integer(req.body.upTo, ['รหัสการแจ้งเตือน', 'notification id']), req.customer.id]);
    res.json({ ok: true });
  });

  router.get('/orders', members.require, async (req, res) => {
    const orders = await db.all('SELECT * FROM orders WHERE customer_id = $1 ORDER BY id DESC LIMIT 100',
      [req.customer.id]);
    res.json((await withItems(db, orders)).map((o) => ({ ...publicOrder(o), phone: o.phone })));
  });

  return router;
}
