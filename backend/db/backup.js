// npm run backup = สำรองทันที, npm run backup:check = ลองกู้ไฟล์ล่าสุดลงฐานข้อมูลชั่วคราว
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { backup, dockerArgs, latestBackup } from '../services/backup.js';

if (process.argv[2] !== 'check') {
  console.log('สำรองแล้ว:', await backup());
} else {
  const file = latestBackup();
  if (!file) throw new Error('ยังไม่มีไฟล์สำรอง ให้รัน npm run backup ก่อน');
  // กู้ลงฐานข้อมูลชั่วคราวแยกต่างหาก ฐานข้อมูลร้านไม่ถูกแตะ (ใช้กับ PostgreSQL ใน Docker)
  const scratch = `restore_check_${Date.now()}`;
  const docker = (args, input) => {
    const r = spawnSync('docker', dockerArgs(...args), { input, encoding: 'utf8', maxBuffer: 1024 ** 3 });
    if (r.status !== 0) throw new Error(r.stderr || r.error?.message);
    return r.stdout.trim();
  };
  docker(['createdb', '-U', 'byteforge', scratch]);
  try {
    const psql = ['psql', '-U', 'byteforge', '-d', scratch, '-v', 'ON_ERROR_STOP=1', '-q'];
    docker(psql, fs.readFileSync(file));
    const counts = docker([...psql, '-tAc',
      "SELECT 'สินค้า ' || (SELECT COUNT(*) FROM products) || ', รูป ' || (SELECT COUNT(*) FROM product_images) || ', คำสั่งซื้อ ' || (SELECT COUNT(*) FROM orders) || ', สมาชิก ' || (SELECT COUNT(*) FROM customers)"]);
    console.log('กู้คืนได้:', file);
    console.log(counts);
  } finally {
    docker(['dropdb', '-U', 'byteforge', scratch]);
  }
}
