// API หน้าร้าน ไม่ต้องเข้าสู่ระบบ (สมาชิกที่เข้าสู่ระบบอยู่ คำสั่งซื้อจะเข้าประวัติ)
import { Router } from 'express';
import { config } from '../config.js';
import { fail } from '../lib/errors.js';
import { createRateLimiter } from '../lib/rateLimit.js';
import { integer } from '../lib/validate.js';
import { BANNER_ORDER, BANNER_SQL, MAX_SLIDES, sendBannerImage } from '../services/banners.js';
import { SELLABLE, loadCategories } from '../services/categories.js';
import { TILE_SQL } from '../services/content.js';
import { fileClaim } from '../services/claims.js';
import { applyCoupon, publicCoupons } from '../services/coupons.js';
import { addReview, productReviews } from '../services/reviews.js';
import { confirmReceived, findOrder, reportProblem, submitSlip } from '../services/escrow.js';
import { createOrder, publicOrder, withItems } from '../services/orders.js';
import { buildReceipt } from '../services/receipts.js';
import { PRODUCTS_SQL, toShopProduct, unitPrice } from '../services/products.js';
import { shippingSettings } from '../services/settings.js';

export function shopRouter(db, members) {
  const router = Router();
  const ordering = createRateLimiter(20, 10 * 60 * 1000); // กันสั่งป่วนจนสต็อกหมด
  const coupons = createRateLimiter(40, 10 * 60 * 1000); // กันเดารหัสคูปอง

  router.get('/categories', async (req, res) => res.json(await loadCategories(db)));

  router.get('/products', async (req, res) => {
    const products = await db.all(`${PRODUCTS_SQL} WHERE ${SELLABLE} ORDER BY p.category, p.price, p.id`);
    res.json(products.map(toShopProduct));
  });

  // ข้อมูลหน้าแรก: แบนเนอร์โปรโมชันและสินค้าขายดี 30 วัน
  router.get('/home', async (req, res) => {
    const banners = await db.all(`SELECT ${BANNER_SQL} FROM banners WHERE active ${BANNER_ORDER} LIMIT ${MAX_SLIDES}`);
    const best = await db.all(`SELECT i.product_id AS id FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE o.status <> 'cancelled' AND o.created_at > now() - interval '30 days'
      GROUP BY i.product_id ORDER BY SUM(i.qty) DESC, i.product_id LIMIT 4`);
    const tiles = await db.all(`SELECT ${TILE_SQL} FROM promo_tiles ORDER BY slot`);
    res.json({ banners, tiles, best: best.map((row) => row.id) });
  });

  router.get('/products/:id/reviews', async (req, res) => {
    res.json(await productReviews(db, integer(req.params.id, ['รหัสสินค้า', 'product id'], 1)));
  });

  router.get('/coupons', async (req, res) => res.json(await publicCoupons(db)));

  // ลองใช้คูปองกับตะกร้า ราคาคิดจากฐานข้อมูล
  router.post('/coupons/check', async (req, res) => {
    if (!coupons.hit(req.ip)) fail(429, 'ลองบ่อยเกินไป กรุณารอสักครู่', 'Too many attempts; please wait');
    const items = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
    let subtotal = 0;
    for (const item of items) {
      const p = await db.get(`SELECT price, sale_price FROM products p WHERE id = $1 AND ${SELLABLE}`,
        [integer(item?.id, ['รหัสสินค้า', 'product id'], 1)]);
      if (p) subtotal += unitPrice(p) * integer(item.qty, ['จำนวน', 'quantity'], 1, 99);
    }
    res.json(await applyCoupon(db, req.body.code, subtotal));
  });

  router.get('/shipping', async (req, res) => res.json(await shippingSettings(db)));

  router.get('/payment-info', (req, res) => res.json(config.bank));

  router.get('/images/:id', async (req, res) => {
    const image = await db.get('SELECT mime, data FROM product_images WHERE id = $1',
      [integer(req.params.id, ['รหัสรูป', 'image id'], 1)]);
    if (!image) fail(404, 'ไม่พบรูป', 'Image not found');
    res.set('Cache-Control', 'public, max-age=86400').type(image.mime).send(image.data);
  });

  router.get('/banner-images/:id', async (req, res) => {
    await sendBannerImage(db, res, integer(req.params.id, ['รหัสรูป', 'image id'], 1), { activeOnly: true });
  });

  router.post('/orders', async (req, res) => {
    if (!ordering.hit(req.ip)) fail(429, 'สั่งซื้อถี่เกินไป กรุณารอสักครู่', 'Too many orders; please wait a moment');
    const customer = await members.current(req);
    res.json(await createOrder(db, req.body, customer?.id));
  });

  // ต้องรู้ทั้งเลขคำสั่งซื้อและเบอร์โทร และไม่ส่งชื่อ/ที่อยู่กลับไป
  const lookup = async (body) => publicOrder((await withItems(db, [await findOrder(db, body)]))[0]);

  router.post('/track', async (req, res) => {
    res.json(await lookup(req.body));
  });

  // ที่อยู่แสดงเฉพาะสมาชิกเจ้าของคำสั่งซื้อ คนที่รู้แค่เลขกับเบอร์เห็นเพียงชื่อ
  router.post('/track/receipt', async (req, res) => {
    const order = await findOrder(db, req.body);
    const customer = await members.current(req);
    const own = Boolean(customer) && customer.id === order.customer_id && !customer.must_change_password;
    res.set('Cache-Control', 'no-store').json(await buildReceipt(db, order, { withAddress: own }));
  });

  for (const [path, action] of [['slip', submitSlip], ['confirm', confirmReceived], ['problem', reportProblem], ['claim', fileClaim], ['review', addReview]]) {
    router.post(`/track/${path}`, async (req, res) => {
      await action(db, req.body);
      res.json(await lookup(req.body));
    });
  }

  return router;
}
