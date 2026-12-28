// เนื้อหาหน้าร้าน: เซตคอมของร้าน บทความ ข้อมูลร้าน และรูปของป้าย/บทความ
import { Router } from 'express';
import { fail } from '../lib/errors.js';
import { integer } from '../lib/validate.js';
import { ARTICLE_SQL, SET_SQL, sendImage } from '../services/content.js';
import { shopInfo } from '../services/settings.js';

export function contentRouter(db) {
  const router = Router();
  const articleId = (value) => integer(value, ['รหัสบทความ', 'article id'], 1);

  router.get('/sets', async (req, res) => res.json(await db.all(`SELECT ${SET_SQL} FROM pc_sets WHERE active ORDER BY id DESC`)));

  router.get('/articles', async (req, res) => {
    res.json(await db.all(`SELECT ${ARTICLE_SQL}, left(replace(body, '## ', ''), 160) AS excerpt, left(replace(body_en, '## ', ''), 160) AS excerpt_en
      FROM articles WHERE active ORDER BY id DESC LIMIT 60`));
  });

  router.get('/articles/:id', async (req, res) => {
    const article = await db.get(`SELECT ${ARTICLE_SQL}, body, body_en FROM articles WHERE id = $1 AND active`, [articleId(req.params.id)]);
    if (!article) fail(404, 'ไม่พบบทความ', 'Article not found');
    res.json(article);
  });

  router.get('/article-images/:id', async (req, res) => {
    await sendImage(db, res, 'articles', 'id', articleId(req.params.id), { activeOnly: true });
  });

  router.get('/tile-images/:slot', async (req, res) => {
    await sendImage(db, res, 'promo_tiles', 'slot', integer(req.params.slot, ['ช่องป้าย', 'tile slot'], 1, 3));
  });

  // ไม่ส่งเลขผู้เสียภาษีออกหน้าร้าน (มีบนใบเสร็จเท่านั้น)
  router.get('/about', async (req, res) => {
    const { name, address, phone } = await shopInfo(db);
    res.json({ name, address, phone });
  });

  return router;
}
