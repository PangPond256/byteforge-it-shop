// ให้คะแนนสินค้าจากคำสั่งซื้อที่สำเร็จแล้ว
import { useState } from 'react';
import { useLang } from '../i18n.jsx';
import { stars } from './Rating.jsx';

export default function ReviewForm({ item, send }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  if (item.my_rating) return <small className="rating">{t('คุณให้คะแนน', 'Your rating')} {stars(item.my_rating)}</small>;
  if (!open) return <button className="secondary" onClick={() => setOpen(true)}>{t('⭐ รีวิวสินค้า', '⭐ Review')}</button>;

  function submit(e) {
    e.preventDefault();
    send('review', { product: item.product_id, ...Object.fromEntries(new FormData(e.target)) });
  }

  return (
    <form className="form review-form" onSubmit={submit}>
      <select name="rating" defaultValue="5" aria-label={t('คะแนน', 'Rating')}>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)} ({n})</option>)}
      </select>
      <textarea name="comment" rows="3" maxLength="1000" placeholder={t('ใช้งานเป็นอย่างไรบ้าง (ไม่บังคับ)', 'How is it? (optional)')} />
      <small className="muted">{t('รีวิวแสดงต่อสาธารณะ โดยปิดชื่อบางส่วน ส่งแล้วแก้ไขไม่ได้', 'Reviews are public with your name partly hidden, and cannot be edited')}</small>
      <div className="toolbar">
        <button>{t('ส่งรีวิว', 'Send')}</button>
        <button type="button" className="secondary" onClick={() => setOpen(false)}>{t('ยกเลิก', 'Cancel')}</button>
      </div>
    </form>
  );
}
