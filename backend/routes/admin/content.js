// จัดการป้ายโปรเล็ก เซตคอมของร้าน และบทความ
import { integer } from '../../lib/validate.js';
import { ARTICLE_SQL, SET_SQL, TILE_SQL, resetTile, saveArticle, saveSet, saveTile, sendImage } from '../../services/content.js';

const rowId = (value) => integer(value, ['รหัสรายการ', 'id'], 1);

export function contentRoutes(router, db) {
  router.get('/tiles', async (req, res) => res.json(await db.all(`SELECT ${TILE_SQL} FROM promo_tiles ORDER BY slot`)));
  router.post('/tiles/:slot', async (req, res) => {
    await saveTile(db, req.params.slot, req.body);
    res.json({ ok: true });
  });
  router.post('/tiles/:slot/reset', async (req, res) => {
    await resetTile(db, req.params.slot);
    res.json({ ok: true });
  });

  router.get('/sets', async (req, res) => res.json(await db.all(`SELECT ${SET_SQL}, active FROM pc_sets ORDER BY id DESC`)));
  router.get('/articles', async (req, res) => {
    res.json(await db.all(`SELECT ${ARTICLE_SQL}, body, body_en, active FROM articles ORDER BY id DESC`));
  });
  router.get('/articles/:id/image', async (req, res) => {
    await sendImage(db, res, 'articles', 'id', rowId(req.params.id));
  });

  for (const [path, table, save] of [['sets', 'pc_sets', saveSet], ['articles', 'articles', saveArticle]]) {
    router.post(`/${path}`, async (req, res) => {
      await save(db, null, req.body);
      res.json({ ok: true });
    });
    router.post(`/${path}/:id`, async (req, res) => {
      await save(db, rowId(req.params.id), req.body);
      res.json({ ok: true });
    });
    router.post(`/${path}/:id/delete`, async (req, res) => {
      await db.pool.query(`DELETE FROM ${table} WHERE id = $1`, [rowId(req.params.id)]);
      res.json({ ok: true });
    });
  }
}
