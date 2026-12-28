// สำรองฐานข้อมูลเป็นไฟล์ SQL: เซิร์ฟเวอร์ทำเองวันละครั้ง และสั่งเองได้ด้วย npm run backup
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
// จัดการเฉพาะไฟล์ชื่อแบบนี้ ไฟล์สำรองที่ตั้งชื่อเองจะไม่ถูกลบ
const AUTO = /^byteforge-auto-\d{8}-\d{6}\.sql$/;
const DAY = 24 * 60 * 60 * 1000;

export const autoBackups = (names) => names.filter((n) => AUTO.test(n)).sort();
export const expired = (names, keep) => autoBackups(names).slice(0, -Math.max(keep, 1));

// ใช้ฐานข้อมูลใน Docker เว้นแต่ตั้ง DATABASE_URL ไว้เอง (ต้องมี pg_dump ในเครื่อง)
export const dockerArgs = (...command) => ['compose', 'exec', '-T', 'postgres', ...command];
const dumpCommand = () => (process.env.DATABASE_URL
  ? ['pg_dump', [`--dbname=${config.connectionString}`, '--no-owner']]
  : ['docker', dockerArgs('pg_dump', '-U', 'byteforge', '-d', 'byteforge', '--no-owner')]);

function run(command, args, file) {
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(file);
    const child = spawn(command, args, { cwd: ROOT, windowsHide: true });
    let errors = '';
    child.stderr.on('data', (chunk) => { errors += chunk; });
    child.on('error', reject);
    child.stdout.pipe(out);
    child.on('close', (code) => {
      const done = () => (code === 0 ? resolve() : reject(new Error(errors.trim() || `${command} exit ${code}`)));
      if (out.writableFinished) done(); else out.on('finish', done);
    });
  });
}

// ไฟล์ที่ดัมป์ไม่จบ (ดิสก์เต็ม ถูกตัดกลางคัน) ต้องไม่ถูกนับเป็นไฟล์สำรอง
function complete(file) {
  const size = fs.statSync(file).size;
  const tail = Buffer.alloc(Math.min(size, 200));
  const handle = fs.openSync(file, 'r');
  fs.readSync(handle, tail, 0, tail.length, size - tail.length);
  fs.closeSync(handle);
  return tail.includes('PostgreSQL database dump complete');
}

export async function backup({ dir = config.backup.dir, keep = config.backup.keep } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toLocaleString('sv-SE').replace(/[-:]/g, '').replace(' ', '-');
  const file = path.join(dir, `byteforge-auto-${stamp}.sql`);
  const partial = `${file}.tmp`;
  try {
    await run(...dumpCommand(), partial);
    if (!complete(partial)) throw new Error('ไฟล์สำรองไม่สมบูรณ์');
    fs.renameSync(partial, file);
  } finally {
    fs.rmSync(partial, { force: true });
  }
  for (const old of expired(fs.readdirSync(dir), keep)) fs.rmSync(path.join(dir, old));
  return file;
}

export function latestBackup(dir = config.backup.dir) {
  const name = fs.existsSync(dir) ? autoBackups(fs.readdirSync(dir)).at(-1) : null;
  return name ? path.join(dir, name) : null;
}

// ตรวจทุกชั่วโมง ถ้าไฟล์ล่าสุดเก่าเกินหนึ่งวันจึงสำรองใหม่
export function scheduleBackups() {
  const check = async () => {
    try {
      const last = latestBackup();
      if (last && Date.now() - fs.statSync(last).mtimeMs < DAY) return;
      console.log('สำรองฐานข้อมูลแล้ว:', await backup());
    } catch (e) {
      console.error('สำรองฐานข้อมูลไม่สำเร็จ:', e.message);
    }
  };
  check();
  setInterval(check, 60 * 60 * 1000).unref();
}
