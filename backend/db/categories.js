// หมวดหมู่สินค้า (รันซ้ำได้ เพิ่มเฉพาะหมวดพื้นฐานที่ยังไม่มี ไม่ทับชื่อหรือสถานะที่ผู้ดูแลแก้ไว้)
import { BUILTIN_CATEGORIES } from '../../shared/catalog.js';

export async function migrateCategories(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS categories (
      key     TEXT PRIMARY KEY,
      th      TEXT NOT NULL,
      en      TEXT NOT NULL,
      icon    TEXT NOT NULL,
      active  BOOLEAN NOT NULL DEFAULT TRUE,
      builtin BOOLEAN NOT NULL DEFAULT FALSE,
      sort    INTEGER NOT NULL DEFAULT 0
    );
  `);
  for (const [sort, { key, th, en }] of BUILTIN_CATEGORIES.entries()) {
    await client.query(`INSERT INTO categories (key, th, en, icon, builtin, sort)
      VALUES ($1,$2,$3,$1,TRUE,$4) ON CONFLICT (key) DO NOTHING`, [key, th, en, sort]);
  }
}
