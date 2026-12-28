// ป้ายโปรเล็ก 2 ช่องข้างสไลด์: ดีลลดแรงสุดตอนนี้ และทางลัดไปจัดสเปค
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';

export default function PromoTiles({ products }) {
  const { t } = useLang();
  const shown = products.filter((p) => p.stock > 0 && p.images.length);
  const off = (p) => (p.list_price ? 1 - p.price / p.list_price : 0);
  // ไม่มีของลดราคา ใช้สินค้ามาใหม่แทน
  const deal = [...shown].sort((a, b) => off(b) - off(a) || b.id - a.id)[0];
  const part = shown.filter((p) => p.category === 'gpu').sort((a, b) => b.price - a.price)[0];

  return (
    <div className="promo-tiles">
      {deal && (
        <Link className="promo-tile deal" to={`/product/${deal.id}`}>
          <span>
            <small>{off(deal) ? t(`ดีลเด็ด ลด ${Math.round(off(deal) * 100)}%`, `Top deal -${Math.round(off(deal) * 100)}%`) : t('มาใหม่', 'Just in')}</small>
            <b>{deal.name}</b>
            <em>{baht(deal.price)}</em>
          </span>
          <img src={`/api/images/${deal.images[0]}`} alt="" />
        </Link>
      )}
      <Link className="promo-tile build" to="/build">
        <span>
          <small>{t('จัดสเปคคอม', 'PC builder')}</small>
          <b>{t('บอกงบ เราจัดให้', 'Tell us your budget')}</b>
          <em>{t('เริ่มเลย', 'Start')} →</em>
        </span>
        {part && <img src={`/api/images/${part.images[0]}`} alt="" />}
      </Link>
    </div>
  );
}
