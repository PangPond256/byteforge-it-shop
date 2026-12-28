// ค่าตั้งของเซิร์ฟเวอร์ อ่านจาก environment (ดู .env.example)
import os from 'node:os';
import path from 'node:path';

export const config = {
  // ช่องทางรับโอน ค่าเริ่มต้นเป็นตัวอย่าง ตั้งของจริงใน .env
  bank: {
    bank: process.env.SHOP_BANK || 'ธนาคารตัวอย่าง',
    accountName: process.env.SHOP_ACCOUNT_NAME || 'ByteForge (บัญชีตัวอย่าง ห้ามโอนจริง)',
    accountNumber: process.env.SHOP_ACCOUNT_NUMBER || '000-0-00000-0',
    promptpay: process.env.SHOP_PROMPTPAY || '',
  },
  port: Number(process.env.PORT) || 3000,
  // ไฟล์สำรองมีข้อมูลลูกค้า จึงเก็บไว้นอกโฟลเดอร์โปรเจกต์ ไม่ให้หลุดขึ้น git
  backup: {
    dir: process.env.BACKUP_DIR || path.join(os.homedir(), 'byteforge-backups'),
    keep: Number(process.env.BACKUP_KEEP) || 14,
  },
  connectionString: process.env.DATABASE_URL || 'postgres://byteforge:byteforge@127.0.0.1:5432/byteforge',
  adminPassword: process.env.ADMIN_PASSWORD,
  ollama: {
    url: process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
    model: process.env.OLLAMA_MODEL || 'gemma3:4b',
    // ค่าเริ่มต้นของ Ollama สั้นมากและตัดข้อมูลทิ้งเงียบ ๆ จึงต้องกำหนดเอง
    numCtx: Number(process.env.OLLAMA_CTX) || 16384,
  },
};
