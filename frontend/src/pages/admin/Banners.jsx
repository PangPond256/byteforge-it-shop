// สไลด์โปรโมชันบนหน้าแรก (ราคาลดตั้งที่หน้าสินค้า)
import { useState } from 'react';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import BannerEditor from './BannerEditor.jsx';
import { ask } from '../../components/dialog.js';

const LIMIT = 8;

export default function Banners({ handle, toast }) {
  const { t } = useLang();
  const [banners, reload] = useData('/api/admin/banners', handle);
  const [editing, setEditing] = useState(null); // {} = เพิ่มใหม่

  async function post(url, body = {}) {
    try {
      await api(url, body);
      await reload();
    } catch (err) {
      handle(err);
    }
  }

  async function remove(b) {
    if (await ask({ title: t(`ลบสไลด์ "${b.title}" ถาวร?`, `Permanently delete the slide "${b.title}"?`), ok: t('ลบ', 'Delete'), danger: true })) post(`/api/admin/banners/${b.id}/delete`);
  }

  const visible = banners?.filter((b) => b.active).length ?? 0;

  return (
    <>
      <div className="slide-bar">
        <p>
          <b>{t(`กำลังแสดง ${visible} จากสูงสุด ${LIMIT} สไลด์`, `${visible} of up to ${LIMIT} slides visible`)}</b><br />
          <small className="muted">{t('หน้าแรกเลื่อนตามลำดับเลขด้านล่าง · ลดราคาสินค้าให้ตั้ง "ราคาโปรโมชัน" ที่หน้าสินค้า', 'The home page follows the numbers below · to discount a product, set its sale price')}</small>
        </p>
        <button onClick={() => setEditing({})}>+ {t('เพิ่มสไลด์', 'Add slide')}</button>
      </div>
      <div className="slide-cards">
        {banners?.map((b, n) => (
          <article key={b.id} className={b.active ? 'slide-card' : 'slide-card off'}>
            <div className={`stage${b.has_image ? '' : ' plain'} theme-${n % 4}`}>
              {b.has_image && <img src={`/api/admin/banners/${b.id}/image?v=${b.image_rev}`} alt="" />}
              {(!b.has_image || b.show_text) && <span><strong>{b.title}</strong>{b.body && <span>{b.body}</span>}</span>}
              <i className="order">{n + 1}</i>
            </div>
            <div className="slide-info">
              <span className={`tag ${b.active ? 'paid' : ''}`}>{b.active ? t('แสดงอยู่', 'Visible') : t('ซ่อนอยู่', 'Hidden')}</span>
              <small className="muted">→ {b.link}</small>
            </div>
            <div className="slide-actions">
              <button onClick={() => setEditing(b)}>{t('แก้ไข', 'Edit')}</button>
              <button className="secondary" onClick={() => post(`/api/admin/banners/${b.id}/toggle`)}>{b.active ? t('ซ่อน', 'Hide') : t('แสดง', 'Show')}</button>
              <button className="secondary" aria-label={t('เลื่อนขึ้น', 'Move earlier')} disabled={n === 0}
                onClick={() => post(`/api/admin/banners/${b.id}/move`, { dir: -1 })}>↑</button>
              <button className="secondary" aria-label={t('เลื่อนลง', 'Move later')} disabled={n === banners.length - 1}
                onClick={() => post(`/api/admin/banners/${b.id}/move`, { dir: 1 })}>↓</button>
              <button className="danger" onClick={() => remove(b)}>{t('ลบ', 'Delete')}</button>
            </div>
          </article>
        ))}
      </div>
      {banners && !banners.length && <p className="muted empty">{t('ยังไม่มีสไลด์ กด "เพิ่มสไลด์" เพื่อเริ่ม', 'No slides yet')}</p>}
      {editing && (
        <BannerEditor key={editing.id ?? 'new'} banner={editing} handle={handle} close={() => setEditing(null)}
          saved={async () => { await reload(); toast?.(t('บันทึกสไลด์แล้ว', 'Slide saved')); }} />
      )}
    </>
  );
}
