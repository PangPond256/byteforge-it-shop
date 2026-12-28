// ผู้ช่วย AI: ใช้โค้ดชุดเดียวกันทั้งหน้าร้านและหลังบ้าน ต่างกันที่ข้อมูลที่ให้โมเดล (context)
import crypto from 'node:crypto';
import { Router } from 'express';
import { cartReply, cartWarning, referred, resolveCart } from '../ai/cart.js';
import { buildRequest } from '../ai/intent.js';
import { recommend } from '../../shared/pcBuilder.js';
import { customerContext, replyLanguage } from '../ai/context.js';
import { withMemory } from '../ai/memory.js';
import { config } from '../config.js';
import { readCookie, setCookie } from '../lib/cookies.js';
import { fail, langOf } from '../lib/errors.js';
import { createRateLimiter } from '../lib/rateLimit.js';
import { text } from '../lib/validate.js';
import { SELLABLE } from '../services/categories.js';
import { publicCoupons } from '../services/coupons.js';
import { toShopProduct } from '../services/products.js';
import { shippingSettings } from '../services/settings.js';

const COOKIES = { shop: 'chat', admin: 'achat' };
const KEEP_MS = 30 * 86400_000;

const shopProducts = async (db) =>
  (await db.all(`SELECT * FROM products p WHERE ${SELLABLE} ORDER BY category, price, id`)).map(toShopProduct);

export const shopContext = (db) => async (history, message, lang) => {
  const products = await shopProducts(db);
  const said = [...history.filter((m) => m.role === 'user').map((m) => m.content), message];
  return customerContext(products, said, lang, await shippingSettings(db), await publicCoupons(db));
};

// คำสั่ง "ใส่ตะกร้า": โค้ดเลือกสินค้าและตอบเอง ไม่ให้โมเดลเดา
export const shopCart = (db) => async (history, message, lang) => {
  const products = await shopProducts(db);
  const result = resolveCart(products, message, referred(products, history));
  if (result) return cartReply(result, lang);
  // จัดชุดตามงบไม่ได้: ตอบด้วยข้อความจากระบบ ไม่ให้โมเดลแต่งชุดขึ้นเอง
  const request = buildRequest(message);
  const error = request && recommend(products, request.use, request.budget, lang).error;
  return error ? { text: error, cards: [] } : null;
};

const unavailable = (lang) => (lang === 'en'
  ? `The AI assistant is unavailable. Check that Ollama is running and has the model ${config.ollama.model}`
  : `ผู้ช่วย AI ยังใช้งานไม่ได้ ตรวจว่า Ollama เปิดอยู่และมีโมเดล ${config.ollama.model}`);

export function createChatRouter(db, ai) {
  // ใช้ร่วมกันทุกห้องแชต กันเครื่องทำงานหนักเกินไป
  const limiter = createRateLimiter(60, 10 * 60 * 1000);
  const busy = new Set();

  // บทสนทนาผูกกับคุกกี้ของผู้ใช้
  const sessionOf = (req, kind) => readCookie(req, COOKIES[kind]);
  const keyOf = (kind, session) => `${kind}:${session}`;
  const historyOf = async (kind, session) => (session
    ? db.all('SELECT role, content, cards FROM chat_messages WHERE session = $1 ORDER BY id', [keyOf(kind, session)])
    : []);

  const save = (kind, session, message, reply, cards) => db.pool.query(
    `INSERT INTO chat_messages (session, role, content, cards)
     VALUES ($1,'user',$2,'{}'), ($1,'assistant',$3,$4)`,
    [keyOf(kind, session), message, reply, cards]);

  // ส่งคำตอบแบบ NDJSON ทีละบรรทัด: cards, text..., แล้วจบด้วย done หรือ error
  async function answer(req, res, kind, context, command) {
    if (!limiter.hit(req.ip)) fail(429, 'ถามบ่อยเกินไป กรุณารอสักครู่', 'Too many questions; please wait a moment');
    const message = text(req.body.message, ['ข้อความ', 'message'], 1000);
    let session = sessionOf(req, kind);
    if (!session) {
      session = crypto.randomBytes(16).toString('hex');
      setCookie(res, COOKIES[kind], session, KEEP_MS);
    }
    if (busy.has(session)) fail(429, 'กำลังตอบคำถามก่อนหน้าอยู่', 'Still answering your previous question');
    busy.add(session);
    try {
      const lang = replyLanguage(message, langOf(req));
      const history = await historyOf(kind, session);
      const done = await command?.(history, message, lang);
      if (done) {
        await save(kind, session, message, done.text, done.cards);
        res.type('application/x-ndjson');
        const events = [{ type: 'cards', cards: done.cards }, ...(done.add ? [{ type: 'add', ...done.add }] : []),
          { type: 'text', text: done.text }, { type: 'done' }];
        return res.end(events.map((e) => `${JSON.stringify(e)}\n`).join(''));
      }
      const { system, cards } = await context(history, message, lang);
      res.type('application/x-ndjson');
      const send = (data) => res.write(`${JSON.stringify(data)}\n`);
      send({ type: 'cards', cards });
      let reply = '';
      try {
        for await (const piece of ai.chat(withMemory(system, history, message))) {
          if (res.destroyed) return; // ผู้ใช้ปิดหน้าไปแล้ว
          reply += piece;
          send({ type: 'text', text: piece });
        }
        if (!reply.trim()) throw new Error('empty reply');
        const warning = kind === 'shop' ? cartWarning(reply, lang) : '';
        if (warning) send({ type: 'text', text: warning });
        await save(kind, session, message, reply.trim() + warning, cards);
        send({ type: 'done' });
      } catch (e) {
        console.error('AI:', e.message);
        send({ type: 'error', error: unavailable(lang) });
      }
      res.end();
    } finally {
      busy.delete(session);
    }
  }

  return (kind, context, command) => {
    const router = Router();
    router.get('/', async (req, res) => {
      res.json(await historyOf(kind, sessionOf(req, kind)));
    });
    router.post('/', (req, res) => answer(req, res, kind, context, command));
    router.post('/reset', async (req, res) => {
      const session = sessionOf(req, kind);
      if (session) await db.pool.query('DELETE FROM chat_messages WHERE session = $1', [keyOf(kind, session)]);
      res.json({ ok: true });
    });
    return router;
  };
}
