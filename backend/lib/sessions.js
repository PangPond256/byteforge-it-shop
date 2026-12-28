// การเข้าสู่ระบบของผู้ดูแล (หายเมื่อรีสตาร์ตเซิร์ฟเวอร์)
import crypto from 'node:crypto';
import { readCookie, setCookie } from './cookies.js';
import { fail } from './errors.js';

const SESSION_MS = 8 * 60 * 60 * 1000;

export function createSessions() {
  const expires = new Map(); // token -> หมดอายุเมื่อ
  return {
    start(res) {
      const token = crypto.randomBytes(32).toString('hex');
      expires.set(token, Date.now() + SESSION_MS);
      setCookie(res, 'sid', token, SESSION_MS);
    },
    end(req) {
      expires.delete(readCookie(req, 'sid'));
    },
    requireAdmin(req, res, next) {
      if (!(expires.get(readCookie(req, 'sid')) > Date.now())) fail(401, 'กรุณาเข้าสู่ระบบ', 'Please sign in');
      next();
    },
  };
}
