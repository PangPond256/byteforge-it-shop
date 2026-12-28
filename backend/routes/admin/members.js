// บัญชีลูกค้า และการออกรหัสผ่านชั่วคราว
import crypto from 'node:crypto';
import { fail } from '../../lib/errors.js';
import { hashPassword } from '../../lib/passwords.js';
import { integer } from '../../lib/validate.js';
import { logEvent } from '../../services/events.js';

const TEMP_HOURS = 24;
// ตัดตัวที่อ่านสับสน (0 O 1 l I) เพราะต้องบอกลูกค้าทางโทรศัพท์
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const temporaryPassword = () => Array.from({ length: 10 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');

export function memberRoutes(router, db) {
  router.get('/members', async (req, res) => {
    res.json(await db.all(`SELECT c.id, c.username, c.name, c.phone, c.created_at, c.reset_requested_at,
        c.must_change_password, c.temp_password_expires, COUNT(o.id)::int AS orders,
        (SELECT code FROM orders WHERE customer_id = c.id ORDER BY id DESC LIMIT 1) AS last_code
      FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
      GROUP BY c.id ORDER BY c.reset_requested_at DESC NULLS LAST, c.id DESC LIMIT 500`));
  });

  // รหัสส่งกลับครั้งเดียว ฐานข้อมูลเก็บเฉพาะ hash และไม่ลงในบันทึกกิจกรรม
  router.post('/members/:id/temp-password', async (req, res) => {
    const id = integer(req.params.id, ['รหัสสมาชิก', 'member id'], 1);
    const password = temporaryPassword();
    const expires = new Date(Date.now() + TEMP_HOURS * 3600_000);
    await db.transaction(async (client) => {
      const customer = await db.get(`UPDATE customers SET password = $1, must_change_password = TRUE,
          temp_password_expires = $2, reset_requested_at = NULL WHERE id = $3 RETURNING username, phone`,
        [hashPassword(password), expires, id], client);
      if (!customer) fail(404, 'ไม่พบสมาชิก', 'Member not found');
      await client.query('DELETE FROM customer_sessions WHERE customer_id = $1', [id]);
      await logEvent(client, { kind: 'password_reset', actor: 'admin', ref: customer.username || customer.phone, customerId: id });
    });
    res.set('Cache-Control', 'no-store').json({ password, expiresAt: expires });
  });
}
