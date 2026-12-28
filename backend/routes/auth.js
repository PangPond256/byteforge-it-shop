import { Router } from 'express';
import { fail } from '../lib/errors.js';
import { verifyPassword } from '../lib/passwords.js';
import { createRateLimiter } from '../lib/rateLimit.js';

export function authRouter(db, sessions) {
  const router = Router();
  const attempts = createRateLimiter(5, 15 * 60 * 1000);

  router.post('/login', async (req, res) => {
    // นับก่อนตรวจ กันการยิงพร้อมกันหลายคำขอ
    if (!attempts.hit(req.ip)) fail(429, 'ลองผิดหลายครั้ง กรุณารอ 15 นาที', 'Too many attempts; wait 15 minutes');
    const user = await db.get('SELECT * FROM admins WHERE username = $1', [String(req.body.username ?? '')]);
    if (!user || !verifyPassword(String(req.body.password ?? ''), user.password)) {
      fail(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'Wrong username or password');
    }
    attempts.reset(req.ip);
    sessions.start(res);
    res.json({ ok: true });
  });

  router.post('/logout', (req, res) => {
    sessions.end(req);
    res.json({ ok: true });
  });

  return router;
}
