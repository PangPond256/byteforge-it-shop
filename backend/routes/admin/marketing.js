import { createCoupon, deleteCoupon, listCoupons, setCouponActive } from '../../services/coupons.js';
import { listReviews, setReviewHidden } from '../../services/reviews.js';
import { integer } from '../../lib/validate.js';

export function marketingRoutes(router, db) {
  router.get('/coupons', async (req, res) => res.json(await listCoupons(db)));
  router.post('/coupons', async (req, res) => {
    await createCoupon(db, req.body);
    res.json({ ok: true });
  });
  router.put('/coupons/:code', async (req, res) => {
    await setCouponActive(db, req.params.code, req.body.active);
    res.json({ ok: true });
  });
  router.delete('/coupons/:code', async (req, res) => {
    await deleteCoupon(db, req.params.code);
    res.json({ ok: true });
  });
  router.get('/reviews', async (req, res) => res.json(await listReviews(db)));
  router.put('/reviews/:id', async (req, res) => {
    await setReviewHidden(db, integer(req.params.id, ['รหัสรีวิว', 'review id'], 1), req.body.hidden);
    res.json({ ok: true });
  });
}
