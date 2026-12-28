import { useState } from 'react';

const PAGE = 20; // แสดงทีละเท่านี้ หน้าจะได้ไม่ยาวเกินไป
import { Link } from 'react-router-dom';
import CategoryIcon from '../../components/CategoryIcon.jsx';
import { ProductCard } from '../../components/product.jsx';
import ProductRow from '../../components/ProductRow.jsx';
import { useFilters } from '../../hooks/useFilters.js';
import { useLang } from '../../i18n.jsx';
import { baht } from '../../lib/format.js';
import { matchesQuery } from '../../lib/search.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { facetLabel, matchesSpecs } from '../../../../shared/facets.js';

export default function Catalog({ products, add, compare }) {
  const { t, lang } = useLang();
  const filters = useFilters();
  const { category, q, brands, min, max, sale, specs } = filters;
  const [sort, setSort] = useState('');
  const [inStock, setInStock] = useState(false);
  const [view, setView] = useState(() => localStorage.getItem('view') === 'grid' ? 'grid' : 'list');
  const choose = (next) => {
    localStorage.setItem('view', next);
    setView(next);
  };
  const Item = view === 'grid' ? ProductCard : ProductRow;

  const list = products.filter((p) =>
    (!category || p.category === category) &&
    (!brands.length || brands.includes(p.brand)) &&
    (!min || p.price >= Number(min)) &&
    (!max || p.price <= Number(max)) &&
    (!inStock || p.stock > 0) &&
    (!sale || (p.list_price && p.stock > 0)) &&
    matchesSpecs(p, specs) &&
    matchesQuery(p, q));
  // เปลี่ยนตัวกรองเมื่อไร กลับไปเริ่มที่หน้าแรก
  const filterKey = [category, q, brands.join(), JSON.stringify(specs), min, max, sale, sort, inStock].join('|');
  const [more, setMore] = useState({ key: '', count: PAGE });
  const shown = more.key === filterKey ? more.count : PAGE;
  if (sort) list.sort((a, b) => (sort === 'asc' ? a.price - b.price : b.price - a.price));
  list.sort((a, b) => !a.stock - !b.stock); // ของหมดอยู่ท้ายรายการเสมอ

  // ป้ายตัวกรองที่เลือกอยู่ กดเพื่อเอาออก
  const active = [
    sale && { label: t('เฉพาะสินค้าลดราคา', 'On sale only'), remove: () => filters.set('sale', '') },
    q && { label: `"${q}"`, remove: () => filters.set('q', '') },
    ...brands.map((b) => ({ label: b, remove: () => filters.toggleBrand(b) })),
    ...Object.entries(specs).flatMap(([id, values]) => values.map((v) => (
      { label: facetLabel(v, lang), remove: () => filters.toggleSpec(id, v) }))),
    min && { label: t(`ตั้งแต่ ${baht(Number(min))}`, `From ${baht(Number(min))}`), remove: () => filters.set('min', '') },
    max && { label: t(`ไม่เกิน ${baht(Number(max))}`, `Up to ${baht(Number(max))}`), remove: () => filters.set('max', '') },
  ].filter(Boolean);
  const reset = () => { filters.clear(); setInStock(false); };

  return (
    <>
      <p className="crumbs">
        <Link to="/">{t('หน้าแรก', 'Home')}</Link> /{' '}
        {CATEGORIES[category]
          ? <><Link to="/products">{t('สินค้าทั้งหมด', 'All products')}</Link> / <span className="muted">{t(CATEGORIES[category])}</span></>
          : <span className="muted">{t('สินค้าทั้งหมด', 'All products')}</span>}
      </p>
      <header className="list-head">
        <CategoryIcon category={CATEGORIES[category] ? category : 'all'} size={30} />
        <div>
          <h2>{CATEGORIES[category] ? t(CATEGORIES[category]) : t('สินค้าทั้งหมด', 'All products')}</h2>
          <small className="muted">{t(`พบ ${list.length} รายการ`, `${list.length} products`)}</small>
        </div>
        <div className="view-switch" role="group" aria-label={t('รูปแบบการแสดง', 'View')}>
          {[['list', '☰', t('รายการ', 'List')], ['grid', '▦', t('ตาราง', 'Grid')]].map(([key, icon, label]) => (
            <button key={key} className={view === key ? 'on' : ''} aria-pressed={view === key} onClick={() => choose(key)}>
              {icon} {label}
            </button>
          ))}
        </div>
      </header>
      <div className="toolbar">
        <input type="search" placeholder={t('ค้นหาชื่อ แบรนด์ หรือ SKU', 'Search name, brand or SKU')} value={q}
          onChange={(e) => filters.set('q', e.target.value)} />
        <select aria-label={t('เรียงลำดับ', 'Sort')} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">{t('เรียงตามหมวด', 'By category')}</option>
          <option value="asc">{t('ราคาต่ำ → สูง', 'Price: low → high')}</option>
          <option value="desc">{t('ราคาสูง → ต่ำ', 'Price: high → low')}</option>
        </select>
        <label>
          <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
          {' '}{t('เฉพาะมีสินค้า', 'In stock only')}
        </label>
      </div>
      {active.length > 0 && (
        <div className="chips">
          {active.map((f, i) => <button key={`${i}-${f.label}`} onClick={f.remove}>{f.label} ✕</button>)}
          <button onClick={reset}>{t('ล้างทั้งหมด', 'Clear all')}</button>
        </div>
      )}
      <div className={view === 'grid' ? 'grid' : 'rows'}>
        {list.slice(0, shown).map((p) => <Item key={p.id} product={p} add={add} compare={compare} />)}
      </div>
      {list.length > shown && (
        <p className="load-more">
          <small className="muted">{t(`แสดง ${shown} จาก ${list.length} รายการ`, `Showing ${shown} of ${list.length}`)}</small>
          <button className="secondary" onClick={() => setMore({ key: filterKey, count: shown + PAGE })}>
            {t('ดูสินค้าเพิ่ม', 'Show more')}
          </button>
        </p>
      )}
      {!products.length && <p className="muted">{t('ร้านยังไม่มีสินค้า กรุณาแวะมาใหม่', 'No products yet, please check back soon')}</p>}
      {!list.length && products.length > 0 && (
        <p>{t('ไม่พบสินค้าที่ตรงกับตัวกรอง', 'No products match these filters')}{' '}
          <button className="secondary" onClick={reset}>{t('ล้างตัวกรอง', 'Clear filters')}</button>
        </p>
      )}
    </>
  );
}
