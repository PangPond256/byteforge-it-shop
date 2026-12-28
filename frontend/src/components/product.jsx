import { Link } from 'react-router-dom';
import { baht } from '../lib/format.js';
import { useLang } from '../i18n.jsx';
import { CATEGORIES } from '../../../shared/catalog.js';
import CategoryIcon from './CategoryIcon.jsx';
import { Heart } from './Heart.jsx';
import { Rating } from './Rating.jsx';

export function Stock({ stock }) {
  const { t } = useLang();
  if (!stock) return <span className="stock out">{t('สินค้าหมด', 'Out of stock')}</span>;
  if (stock <= 5) return <span className="stock low">{t(`เหลือ ${stock} ชิ้น`, `Only ${stock} left`)}</span>;
  return <span className="stock ok">{t(`มีสินค้า ${stock} ชิ้น`, `${stock} in stock`)}</span>;
}

export function Thumb({ product }) {
  const { t } = useLang();
  return product.images?.length
    ? <img className="thumb" src={`/api/images/${product.images[0]}`} alt={product.name} loading="lazy" />
    : <div className="thumb"><CategoryIcon category={product.category} size={56} /><span>{t(CATEGORIES[product.category])}</span></div>;
}

export function Price({ product: p, big }) {
  return (
    <div className={big ? 'price big' : 'price'}>
      {baht(p.price)}
      {p.list_price && <> <s className="muted">{baht(p.list_price)}</s> <span className="sale">-{Math.round(100 - (p.price * 100) / p.list_price)}%</span></>}
    </div>
  );
}

// สเปคสั้น ๆ บนการ์ด เอาจากข้อมูลจริงของสินค้า
function specLine(p, lang) {
  const specs = (lang === 'en' && p.specs_en?.length ? p.specs_en : p.specs) || [];
  return [p.socket, p.ram_type, ...specs.filter(([name]) => name !== 'เหมาะกับ' && name !== 'Best for').map(([, value]) => value)].filter(Boolean).slice(0, 3).join(' · ');
}

export function ProductCard({ product: p, add, compare }) {
  const { lang, t } = useLang();
  return (
    <article className="card">
      <Link to={`/product/${p.id}`} className="card-media">
        <Thumb product={p} />
        {p.list_price && <span className="ribbon">-{Math.round(100 - (p.price * 100) / p.list_price)}%</span>}
      </Link>
      <Heart product={p} />
      <small className="muted">{p.brand}</small>
      <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
      <p className="spec-line">{specLine(p, lang)}</p>
      <Rating value={p.rating} count={p.reviews} />
      {p.stock <= 5 && <Stock stock={p.stock} />}
      <Price product={p} />
      <button disabled={!p.stock} onClick={() => add([p.id])}>{t('หยิบใส่ตะกร้า', 'Add to cart')}</button>
      {compare && (
        <label className="compare-check">
          <input type="checkbox" checked={compare.has(p.id)} onChange={() => compare.toggle(p)} /> {t('เปรียบเทียบ', 'Compare')}
        </label>
      )}
    </article>
  );
}
