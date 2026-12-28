// การเชื่อมต่อ PostgreSQL และการเตรียมฐานข้อมูลตอนเริ่มระบบ
import crypto from 'node:crypto';
import fs from 'node:fs';
import pg from 'pg';
import { hashPassword } from '../lib/passwords.js';
import { migrateMembers } from './members.js';
import { migrateCategories } from './categories.js';
import { migrateContent } from './content.js';
import { migrateExtras } from './extras.js';
import { migrate } from './migrate.js';
import { seedProducts } from './seed.js';
import { migrateBanners, migrateService } from './service.js';

export async function openDb({ connectionString, schema, adminPassword, seed = false }) {
  const pool = new pg.Pool({
    connectionString,
    ...(schema && { options: `-c search_path=${schema}` }),
  });
  pool.on('error', (e) => console.error('PostgreSQL:', e.message));

  // client = การเชื่อมต่อของ transaction ถ้าไม่ส่งมาจะใช้ pool
  const all = async (sql, args, client = pool) => (await client.query(sql, args)).rows;
  const get = async (sql, args, client = pool) => (await all(sql, args, client))[0];

  async function transaction(fn) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  await pool.query(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  if (seed) await transaction(seedProducts);
  await transaction(migrate);
  await transaction(migrateMembers);
  await transaction(migrateService);
  await transaction(migrateBanners);
  await transaction(migrateExtras);
  await transaction(migrateCategories);
  await transaction(migrateContent);
  await createAdmin(pool, adminPassword);

  return { pool, all, get, transaction };
}

async function createAdmin(pool, adminPassword) {
  if ((await pool.query('SELECT 1 FROM admins LIMIT 1')).rowCount) return;
  const password = adminPassword || crypto.randomBytes(6).toString('base64url');
  await pool.query('INSERT INTO admins (username, password) VALUES ($1,$2)', ['admin', hashPassword(password)]);
  if (!adminPassword) {
    console.log(`\n  สร้างบัญชีผู้ดูแลแล้ว  user: admin  password: ${password}`);
    console.log('  (แสดงครั้งเดียว กรุณาจดไว้)\n');
  }
}
