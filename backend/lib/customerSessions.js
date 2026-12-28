// การเข้าสู่ระบบของสมาชิก เก็บในฐานข้อมูล จึงไม่หลุดเมื่อรีสตาร์ตเซิร์ฟเวอร์
import crypto from 'node:crypto';
import { readCookie, setCookie } from './cookies.js';
import { fail } from './errors.js';

const SESSION_MS = 30 * 86400_000;
const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function createCustomerSessions(db) {
  const current = async (req) => {
    const token = readCookie(req, 'uid');
    if (!token) return undefined;
    return db.get(`SELECT c.* FROM customer_sessions s JOIN customers c ON c.id = s.customer_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`, [hash(token)]);
  };
  const signedIn = async (req, res, next) => {
    req.customer = await current(req);
    if (!req.customer) fail(401, 'กรุณาเข้าสู่ระบบ', 'Please sign in');
    next();
  };
  return {
    current,
    signedIn,
    async start(res, customerId) {
      const token = crypto.randomBytes(32).toString('hex');
      await db.pool.query('INSERT INTO customer_sessions VALUES ($1,$2,$3)',
        [hash(token), customerId, new Date(Date.now() + SESSION_MS)]);
      setCookie(res, 'uid', token, SESSION_MS);
    },
    async end(req, res) {
      const token = readCookie(req, 'uid');
      if (token) await db.pool.query('DELETE FROM customer_sessions WHERE token_hash = $1', [hash(token)]);
      res.clearCookie('uid');
      res.clearCookie('chat'); // เครื่องที่ใช้ร่วมกัน คนถัดไปต้องไม่เห็นแชตเดิม
    },
    async require(req, res, next) {
      req.customer = await current(req);
      if (!req.customer) fail(401, 'กรุณาเข้าสู่ระบบ', 'Please sign in');
      if (req.customer.must_change_password) fail(403, 'กรุณาตั้งรหัสผ่านใหม่ก่อน', 'Please set a new password first');
      next();
    },
  };
}
