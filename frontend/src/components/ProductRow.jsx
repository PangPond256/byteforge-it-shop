// สินค้าแบบแถวแนวนอนในหน้าสินค้า: เห็นสเปคหลักโดยไม่ต้องกดเข้าไป
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { specRows } from '../lib/specs.js';
import { Heart } from './Heart.jsx';
import { Price, Stock, Thumb } from './product.jsx';
import { Rating } from './Rating.jsx';

export default function ProductRow({ product: p, add, compare }) {
  const { lang, t } = useLang();
  return (
    <article className="row-card">
      <Link to={`/product/${p.id}`} className="row-media"><Thumb product={p} /></Link>
      <Heart product={p} />
      <div className="row-info">
        <small className="muted">{p.brand} · {p.sku}</small>
        <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
        <Rating value={p.rating} count={p.reviews} />
        <ul>
          {specRows(p, lang, t).slice(0, 4).map(([key, value], n) => <li key={n}><span>{key}</span> {value}</li>)}
        </ul>
      </div>
      <div className="row-buy">
        <Price product={p} />
        <Stock stock={p.stock} />
        <button disabled={!p.stock} onClick={() => add([p.id])}>{t('หยิบใส่ตะกร้า', 'Add to cart')}</button>
        <label className="compare-check">
          <input type="checkbox" checked={compare.has(p.id)} onChange={() => compare.toggle(p)} /> {t('เปรียบเทียบ', 'Compare')}
        </label>
      </div>
    </article>
  );
}
