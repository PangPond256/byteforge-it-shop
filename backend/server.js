import { createApp } from './app.js';
import { config } from './config.js';
import { scheduleBackups } from './services/backup.js';

const { port, connectionString, adminPassword } = config;

try {
  const { app } = await createApp({ connectionString, adminPassword });
  app.listen(port, '127.0.0.1', (err) => {
    if (err) throw err;
    console.log(`หน้าร้าน   http://localhost:${port}`);
    console.log(`หลังบ้าน  http://localhost:${port}/admin`);
    scheduleBackups();
  });
} catch (e) {
  console.error('เริ่มระบบไม่ได้:', e.message || e.code);
  console.error('ตรวจว่า PostgreSQL ทำงานอยู่ (npm run db)');
  process.exit(1);
}
