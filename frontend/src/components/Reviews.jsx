// รีวิวจากผู้ซื้อจริง บนหน้าสินค้า
import { useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';
import { time } from '../lib/format.js';
import { stars } from './Rating.jsx';

export default function Reviews({ productId, rating, count }) {
  const { lang, t } = useLang();
  const [reviews, setReviews] = useState([]);
  useEffect(() => { api(`/api/products/${productId}/reviews`).then(setReviews).catch(() => {}); }, [productId]);

  return (
    <section className="panel reviews">
      <h3>{t('รีวิวจากผู้ซื้อจริง', 'Verified buyer reviews')}{count > 0 && ` · ${rating}/5 (${count})`}</h3>
      {!reviews.length && <p className="muted">{t('ยังไม่มีรีวิว ผู้ซื้อรีวิวได้ที่หน้าคำสั่งซื้อเมื่อคำสั่งซื้อสำเร็จ', 'No reviews yet. Buyers can review from the order page once the order is completed.')}</p>}
      {reviews.map((r) => (
        <article key={r.id}>
          <span className="rating" aria-label={`${r.rating}/5`}>{stars(r.rating)}</span>{' '}
          <b>{r.name}</b> <small className="muted">{time(r.created_at, lang)}</small>
          {r.comment && <p>{r.comment}</p>}
        </article>
      ))}
    </section>
  );
}
