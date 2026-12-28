// ป้ายโปรเล็ก 3 ช่องใต้สไลด์: ปล่อยให้ระบบเลือก หรือกำหนดเอง
import { useState } from 'react';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import TileEditor from './TileEditor.jsx';

export default function Tiles({ handle, toast }) {
  const { t } = useLang();
  const [tiles, reload] = useData('/api/admin/tiles', handle);
  const [editing, setEditing] = useState(null);
  const names = [t('ช่องซ้าย', 'Left tile'), t('ช่องกลาง', 'Middle tile'), t('ช่องขวา', 'Right tile')];
  const automatic = [
    t('ระบบเลือก: สินค้าลดแรงสุด หรือสินค้ามาใหม่', 'Automatic: biggest discount, or the newest product'),
    t('ระบบเลือก: ทางลัดไปจัดสเปคคอม', 'Automatic: PC builder shortcut'),
    t('ระบบเลือก: ทางลัดไปโน้ตบุ๊ก', 'Automatic: notebook shortcut'),
  ];

  async function reset(slot) {
    try {
      await api(`/api/admin/tiles/${slot}/reset`, {});
      await reload();
      toast(t('กลับไปให้ระบบเลือกแล้ว', 'Back to automatic'));
    } catch (err) {
      handle(err);
    }
  }

  return (
    <section className="admin-block">
      <h2>{t('ป้ายโปรเล็กใต้สไลด์', 'Small promo tiles')}</h2>
      <div className="slide-cards">
        {tiles && [1, 2, 3].map((slot) => {
          const tile = tiles.find((x) => x.slot === slot);
          return (
            <article key={slot} className="slide-card">
              <div className={`promo-tile ${['deal', 'build', 'note'][slot - 1]}`}>
                <span>
                  {tile?.label && <small>{tile.label}</small>}
                  <b>{tile ? tile.title : automatic[slot - 1]}</b>
                </span>
                {tile?.has_image && <img src={`/api/tile-images/${slot}?v=${tile.image_rev}`} alt="" />}
              </div>
              <div className="slide-info">
                <span className={`tag ${tile ? 'paid' : ''}`}>{names[slot - 1]} · {tile ? t('กำหนดเอง', 'Custom') : t('อัตโนมัติ', 'Automatic')}</span>
                {tile && <small className="muted">→ {tile.link}</small>}
              </div>
              <div className="slide-actions">
                <button onClick={() => setEditing(tile ?? { slot, isNew: true })}>{t('แก้ไข', 'Edit')}</button>
                {tile && <button className="secondary" onClick={() => reset(slot)}>{t('ให้ระบบเลือก', 'Use automatic')}</button>}
              </div>
            </article>
          );
        })}
      </div>
      {editing && (
        <TileEditor key={editing.slot} tile={editing} handle={handle} close={() => setEditing(null)}
          saved={async () => { await reload(); toast(t('บันทึกป้ายแล้ว', 'Tile saved')); }} />
      )}
    </section>
  );
}
