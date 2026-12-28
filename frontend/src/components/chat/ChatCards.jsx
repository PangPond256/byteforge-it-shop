import { Link } from 'react-router-dom';
import CategoryIcon from '../CategoryIcon.jsx';
import { useLang } from '../../i18n.jsx';
import { baht } from '../../lib/format.js';

// รายการจากฐานข้อมูลโดยตรง ไม่ได้มาจาก AI จึงครบและตรงเสมอ
export function ChatCards({ ids, products, add }) {
  const { t } = useLang();
  const list = (ids ?? []).map((id) => products?.find((p) => p.id === id)).filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="chat-cards">
      <small>{t(`ข้อมูลจากระบบ ${list.length} รายการ`, `${list.length} item(s) from the shop system`)}</small>
      {list.map((p) => (
        <div key={p.id} className="chat-card">
          <Link to={`/product/${p.id}`}>
            {p.images?.[0]
              ? <img src={`/api/images/${p.images[0]}`} alt="" loading="lazy" />
              : <CategoryIcon category={p.category} size={28} />}
            <span>
              <b>{p.name}</b>
              <small>{baht(p.price)} · {p.stock ? t(`เหลือ ${p.stock}`, `${p.stock} left`) : t('หมด', 'sold out')}</small>
            </span>
          </Link>
          {add && <button disabled={!p.stock} onClick={() => add([p.id])} aria-label={t(`ใส่ ${p.name} ลงตะกร้า`, `Add ${p.name} to cart`)}>+🛒</button>}
        </div>
      ))}
    </div>
  );
}
