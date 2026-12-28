// ตั้งรหัสผ่านบัญชี admin ใหม่ตามค่า ADMIN_PASSWORD ใน .env:  npm run admin:reset
import pg from 'pg';
import { config } from '../config.js';
import { hashPassword } from '../lib/passwords.js';

if (!config.adminPassword) {
  console.error('ยังไม่ได้ตั้ง ADMIN_PASSWORD ในไฟล์ .env');
  process.exit(1);
}

const client = new pg.Client({ connectionString: config.connectionString });
await client.connect();
try {
  const { rowCount } = await client.query('UPDATE admins SET password = $1 WHERE username = $2',
    [hashPassword(config.adminPassword), 'admin']);
  if (rowCount) console.log('ตั้งรหัสผ่านใหม่ให้บัญชี admin แล้ว');
  else console.log('ยังไม่มีบัญชี admin ระบบจะสร้างให้เมื่อรัน npm run dev');
} finally {
  await client.end();
}
