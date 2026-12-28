// ค่าจัดส่ง ระยะประกัน และเรื่องเคลม
import { CATEGORIES } from '../../../shared/catalog.js';
import { fail } from '../../lib/errors.js';
import { integer } from '../../lib/validate.js';
import { listClaims, updateClaim } from '../../services/claims.js';
import { saveShipping, saveShopInfo, saveStockAlert, shippingSettings, shopInfo, stockAlertLevel } from '../../services/settings.js';

export function serviceRoutes(router, db) {
  router.get('/shipping', async (req, res) => res.json(await shippingSettings(db)));
  router.put('/shipping', async (req, res) => res.json(await saveShipping(db, req.body)));

  router.get('/shop-info', async (req, res) => res.json(await shopInfo(db)));
  router.put('/shop-info', async (req, res) => res.json(await saveShopInfo(db, req.body)));

  router.get('/stock-alert', async (req, res) => res.json({ level: await stockAlertLevel(db) }));
  router.put('/stock-alert', async (req, res) => res.json(await saveStockAlert(db, req.body)));

  // ตั้งระยะประกันทั้งหมวดในครั้งเดียว
  router.post('/warranty', async (req, res) => {
    if (!Object.hasOwn(CATEGORIES, req.body.category)) fail(400, 'หมวดหมู่ไม่ถูกต้อง', 'Invalid category');
    const months = integer(req.body.months, ['ระยะประกัน (เดือน)', 'warranty (months)'], 0, 120);
    const r = await db.pool.query('UPDATE products SET warranty_months = $1 WHERE category = $2', [months, req.body.category]);
    res.json({ updated: r.rowCount });
  });

  router.get('/claims', async (req, res) => res.json(await listClaims(db)));
  // รูปอาการเสีย ดูได้เฉพาะผู้ดูแล
  router.get('/claim-photos/:id', async (req, res) => {
    const photo = await db.get('SELECT mime, data FROM claim_photos WHERE id = $1',
      [integer(req.params.id, ['รหัสรูป', 'image id'], 1)]);
    if (!photo) fail(404, 'ไม่พบรูป', 'Image not found');
    res.set('Cache-Control', 'no-store').type(photo.mime).send(photo.data);
  });

  router.post('/claims/:id', async (req, res) => {
    await updateClaim(db, integer(req.params.id, ['รหัสเรื่องเคลม', 'claim id'], 1), req.body);
    res.json({ ok: true });
  });
}
