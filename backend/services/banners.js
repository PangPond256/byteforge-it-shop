// แบนเนอร์: คอลัมน์ที่ส่งออก ลำดับสไลด์ และการส่งรูป
import { fail } from '../lib/errors.js';

export const MAX_SLIDES = 8;
export const BANNER_SQL = 'id, title, title_en, body, body_en, link, show_text, image IS NOT NULL AS has_image, image_rev';
export const BANNER_ORDER = 'ORDER BY position, id DESC';

export async function sendBannerImage(db, res, id, { activeOnly }) {
  const banner = await db.get(
    `SELECT mime, image FROM banners WHERE id = $1 AND image IS NOT NULL ${activeOnly ? 'AND active' : ''}`, [id]);
  if (!banner) fail(404, 'ไม่พบรูป', 'Image not found');
  res.set('Cache-Control', activeOnly ? 'public, max-age=86400' : 'no-store').type(banner.mime).send(banner.image);
}
