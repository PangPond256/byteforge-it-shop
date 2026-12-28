// ประกอบแอป: middleware, เส้นทาง API และหน้าเว็บที่ build แล้ว
import { fileURLToPath } from 'node:url';
import express from 'express';
import { ollama } from './ai/ollama.js';
import { openDb } from './db/index.js';
import { compressText, compressedAssets } from './lib/compress.js';
import { createCustomerSessions } from './lib/customerSessions.js';
import { errorHandler, fail } from './lib/errors.js';
import { createSessions } from './lib/sessions.js';
import { accountRouter } from './routes/account.js';
import { adminRouter } from './routes/admin/index.js';
import { authRouter } from './routes/auth.js';
import { contentRouter } from './routes/content.js';
import { createChatRouter, shopCart, shopContext } from './routes/chat.js';
import { loadCategories } from './services/categories.js';
import { shopRouter } from './routes/shop.js';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));

export async function createApp({ connectionString, schema, adminPassword, seed, ai = ollama } = {}) {
  const db = await openDb({ connectionString, schema, adminPassword, seed });
  await loadCategories(db);
  const sessions = createSessions();
  const members = createCustomerSessions(db);
  const chatRouter = createChatRouter(db, ai);

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'",
    });
    next();
  });
  app.use(compressText);
  // บังคับ JSON สำหรับคำขอที่แก้ข้อมูล เพื่อกันฟอร์มจากเว็บอื่นยิงเข้ามา
  app.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && !req.is('application/json')) fail(415, 'ต้องส่งเป็น JSON', 'JSON required');
    next();
  });
  // รูปมีขนาดใหญ่ จึงตรวจสิทธิ์ก่อนแล้วค่อยรับข้อมูล
  app.post('/api/admin/products/:id/images', sessions.requireAdmin, express.json({ limit: '4.5mb' }));
  app.post(['/api/admin/banners', '/api/admin/banners/:id/image'], sessions.requireAdmin, express.json({ limit: '4.5mb' }));
  app.post(['/api/admin/tiles/:slot', '/api/admin/articles', '/api/admin/articles/:id'], sessions.requireAdmin, express.json({ limit: '4.5mb' }));
  app.post(['/api/track/slip', '/api/track/claim'], express.json({ limit: '4.5mb' }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', shopRouter(db, members));
  app.use('/api', contentRouter(db));
  app.use('/api/account', accountRouter(db, members));
  app.use('/api', authRouter(db, sessions));
  app.use('/api/chat', chatRouter('shop', shopContext(db), shopCart(db)));
  app.use('/api/admin', sessions.requireAdmin, adminRouter(db, chatRouter));
  app.use('/api', () => fail(404, 'ไม่พบหน้าที่ต้องการ', 'Not found'));

  // เสิร์ฟ React ที่ build แล้ว
  app.use('/assets', compressedAssets(`${DIST}/assets`), express.static(`${DIST}/assets`, { immutable: true, maxAge: '1y' }));
  app.use(express.static(DIST));
  app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: DIST }));
  app.use(errorHandler);

  return { app, pool: db.pool, db };
}
