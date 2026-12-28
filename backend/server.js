import { createApp } from './app.js';
import { config } from './config.js';
import { warmUp } from './ai/ollama.js';
import { scheduleBackups } from './services/backup.js';
import { expireUnpaid } from './services/orders.js';

const { port, connectionString, adminPassword } = config;

try {
  const { app, db } = await createApp({ connectionString, adminPassword });
  app.listen(port, '127.0.0.1', (err) => {
    if (err) throw err;
    console.log(`หน้าร้าน   http://localhost:${port}`);
    console.log(`หลังบ้าน  http://localhost:${port}/admin`);
    scheduleBackups();
    // ตรวจคำสั่งซื้อค้างชำระตอนเปิดเครื่องและทุก 10 นาที
    const sweep = () => expireUnpaid(db).catch((e) => console.error('ยกเลิกคำสั่งซื้อค้างชำระไม่สำเร็จ:', e.message));
    sweep();
    setInterval(sweep, 10 * 60_000).unref();
    warmUp();
  });
} catch (e) {
  console.error('เริ่มระบบไม่ได้:', e.message || e.code);
  console.error('ตรวจว่า PostgreSQL ทำงานอยู่ (npm run db)');
  process.exit(1);
}
