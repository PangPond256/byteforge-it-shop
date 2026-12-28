// จัดการแบนเนอร์โปรโมชันบนหน้าแรก (สไลด์เรียงตามลำดับที่ตั้งไว้)
import { fail } from '../../lib/errors.js';
import { integer, text } from '../../lib/validate.js';
import { BANNER_ORDER, BANNER_SQL, sendBannerImage } from '../../services/banners.js';
import { decodeImage } from '../../services/images.js';

const bannerId = (value) => integer(value, ['รหัสแบนเนอร์', 'banner id'], 1);
const optional = (value, max) => String(value ?? '').trim().slice(0, max);

// [title, title_en, body, body_en, link]
function textFields(body) {
  const link = optional(body.link, 200) || '/products';
  // ลิงก์ภายในเว็บเท่านั้น
  if (!/^\/(?![/\\])/.test(link)) fail(400, 'ลิงก์ต้องขึ้นต้นด้วย /', 'The link must start with /');
  return [text(body.title, ['หัวข้อ', 'title'], 100), optional(body.title_en, 100),
    optional(body.body, 300), optional(body.body_en, 300), link];
}

export function bannerRoutes(router, db) {
  router.get('/banners', async (req, res) => {
    res.json(await db.all(`SELECT ${BANNER_SQL}, active FROM banners ${BANNER_ORDER}`));
  });

  router.get('/banners/:id/image', async (req, res) => {
    await sendBannerImage(db, res, bannerId(req.params.id), { activeOnly: false });
  });

  router.post('/banners', async (req, res) => {
    const fields = textFields(req.body);
    const image = req.body.image ? decodeImage(req.body.image) : null;
    // แบนเนอร์ใหม่ขึ้นเป็นสไลด์แรก
    await db.pool.query(`INSERT INTO banners (title, title_en, body, body_en, link, image, mime, show_text, position)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8, (SELECT COALESCE(MIN(position), 1) - 1 FROM banners))`, [
      ...fields,
      image?.data ?? null, image?.mime ?? null, !image || req.body.show_text !== false]);
    res.json({ ok: true });
  });

  // แก้ข้อความและลิงก์ของสไลด์
  router.put('/banners/:id', async (req, res) => {
    const fields = textFields(req.body);
    const { rowCount } = await db.pool.query(`UPDATE banners SET title = $1, title_en = $2, body = $3, body_en = $4,
      link = $5, show_text = $6 WHERE id = $7`, [...fields, req.body.show_text !== false, bannerId(req.params.id)]);
    if (!rowCount) fail(404, 'ไม่พบสไลด์', 'Slide not found');
    res.json({ ok: true });
  });

  // ใส่หรือเปลี่ยนรูปของแบนเนอร์ที่มีอยู่
  router.post('/banners/:id/image', async (req, res) => {
    const id = bannerId(req.params.id);
    const image = decodeImage(req.body.image);
    await db.pool.query('UPDATE banners SET image = $1, mime = $2, image_rev = image_rev + 1 WHERE id = $3',
      [image.data, image.mime, id]);
    res.json({ ok: true });
  });

  // สลับลำดับกับสไลด์ข้างเคียง dir: -1 = เลื่อนขึ้น, 1 = เลื่อนลง
  router.post('/banners/:id/move', async (req, res) => {
    const id = bannerId(req.params.id);
    const step = req.body.dir === -1 ? -1 : 1;
    await db.transaction(async (client) => {
      const ids = (await db.all(`SELECT id FROM banners ${BANNER_ORDER} FOR UPDATE`, [], client)).map((b) => b.id);
      const from = ids.indexOf(id);
      const to = from + step;
      if (from < 0 || to < 0 || to >= ids.length) return;
      [ids[from], ids[to]] = [ids[to], ids[from]];
      for (const [position, bannerAt] of ids.entries()) {
        await client.query('UPDATE banners SET position = $1 WHERE id = $2', [position, bannerAt]);
      }
    });
    res.json({ ok: true });
  });

  router.post('/banners/:id/toggle', async (req, res) => {
    await db.pool.query('UPDATE banners SET active = NOT active WHERE id = $1', [bannerId(req.params.id)]);
    res.json({ ok: true });
  });

  router.post('/banners/:id/delete', async (req, res) => {
    await db.pool.query('DELETE FROM banners WHERE id = $1', [bannerId(req.params.id)]);
    res.json({ ok: true });
  });
}
