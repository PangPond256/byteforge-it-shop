// สมาชิก: สมัคร เข้าสู่ระบบ ข้อมูลจัดส่ง รหัสผ่าน และประวัติคำสั่งซื้อ
import { Router } from 'express';
import { fail } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { createRateLimiter } from '../lib/rateLimit.js';
import { integer, phoneNumber, text } from '../lib/validate.js';
import { customerInbox } from '../services/events.js';
import { publicOrder, withItems } from '../services/orders.js';

const profile = (c) => ({ name: c.name, phone: c.phone, address: c.address });

function newPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 100) {
    fail(400, 'รหัสผ่านต้องยาว 8 ตัวอักษรขึ้นไป', 'The password needs at least 8 characters');
  }
  return value;
}

const address = (value) => String(value ?? '').trim().slice(0, 500);

export function accountRouter(db, members) {
  const router = Router();
  const logins = createRateLimiter(10, 15 * 60 * 1000);
  const signups = createRateLimiter(10, 60 * 60 * 1000);

  router.get('/me', async (req, res) => {
    const customer = await members.current(req);
    res.json({ customer: customer ? profile(customer) : null });
  });

  router.post('/register', async (req, res) => {
    if (!signups.hit(req.ip)) fail(429, 'สมัครบ่อยเกินไป กรุณารอสักครู่', 'Too many sign-ups; please wait');
    const values = [phoneNumber(req.body.phone), text(req.body.name, ['ชื่อ', 'name'], 100),
      address(req.body.address), hashPassword(newPassword(req.body.password))];
    const customer = await db.get(`INSERT INTO customers (phone, name, address, password)
      VALUES ($1,$2,$3,$4) ON CONFLICT (phone) DO NOTHING RETURNING *`, values);
    if (!customer) fail(409, 'เบอร์นี้สมัครสมาชิกแล้ว', 'This phone number already has an account');
    await members.start(res, customer.id);
    res.json({ customer: profile(customer) });
  });

  router.post('/login', async (req, res) => {
    if (!logins.hit(req.ip)) fail(429, 'ลองผิดหลายครั้ง กรุณารอ 15 นาที', 'Too many attempts; wait 15 minutes');
    const customer = await db.get('SELECT * FROM customers WHERE phone = $1', [String(req.body.phone ?? '').trim()]);
    if (!customer || !verifyPassword(String(req.body.password ?? ''), customer.password)) {
      fail(401, 'เบอร์โทรหรือรหัสผ่านไม่ถูกต้อง', 'Wrong phone number or password');
    }
    logins.reset(req.ip);
    await members.start(res, customer.id);
    res.json({ customer: profile(customer) });
  });

  router.post('/logout', async (req, res) => {
    await members.end(req, res);
    res.json({ ok: true });
  });

  router.put('/profile', members.require, async (req, res) => {
    const customer = await db.get('UPDATE customers SET name = $1, address = $2 WHERE id = $3 RETURNING *',
      [text(req.body.name, ['ชื่อ', 'name'], 100), address(req.body.address), req.customer.id]);
    res.json({ customer: profile(customer) });
  });

  router.post('/password', members.require, async (req, res) => {
    if (!logins.hit(req.ip)) fail(429, 'ลองผิดหลายครั้ง กรุณารอ 15 นาที', 'Too many attempts; wait 15 minutes');
    if (!verifyPassword(String(req.body.current ?? ''), req.customer.password)) {
      fail(403, 'รหัสผ่านเดิมไม่ถูกต้อง', 'The current password is wrong');
    }
    logins.reset(req.ip);
    await db.pool.query('UPDATE customers SET password = $1 WHERE id = $2',
      [hashPassword(newPassword(req.body.password)), req.customer.id]);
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
