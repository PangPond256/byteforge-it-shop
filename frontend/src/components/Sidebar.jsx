// แถบซ้ายของหน้าร้าน: หมวดสินค้า ทางลัด และตัวกรองเมื่ออยู่หน้าสินค้า
import { Fragment, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useFilters } from '../hooks/useFilters.js';
import { useLang } from '../i18n.jsx';
import { groupedCategories } from '../../../shared/catalog.js';
import { facetLabel, facetsFor } from '../../../shared/facets.js';
import CategoryIcon from './CategoryIcon.jsx';

function Filters({ products }) {
  const { t, lang } = useLang();
  const filters = useFilters();
  const [wide] = useState(() => window.matchMedia('(min-width: 901px)').matches);
  const inCategory = products.filter((p) => !filters.category || p.category === filters.category);
  const brands = [...new Set([...inCategory.map((p) => p.brand), ...filters.brands])].sort();
  // สเปคแสดงเมื่อเลือกหมวดแล้ว ไม่อย่างนั้นหัวข้อต่างชนิดจะปนกัน
  const facets = filters.category ? facetsFor(inCategory, filters.specs) : [];

  return (
    <details className="side-box filters" open={wide}>
      <summary>{t('ตัวกรอง', 'Filters')}</summary>
      <fieldset>
        <legend>{t('ช่วงราคา (บาท)', 'Price range (baht)')}</legend>
        <div className="price-range">
          {['min', 'max'].map((key) => (
            <input key={key} type="number" min="0" step="500" value={filters[key]}
              aria-label={key === 'min' ? t('ราคาต่ำสุด', 'Minimum price') : t('ราคาสูงสุด', 'Maximum price')}
              placeholder={key === 'min' ? t('ต่ำสุด', 'Min') : t('สูงสุด', 'Max')}
              onChange={(e) => filters.set(key, e.target.value)} />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t('แบรนด์', 'Brand')}</legend>
        {brands.map((brand) => (
          <label key={brand}>
            <input type="checkbox" checked={filters.brands.includes(brand)} onChange={() => filters.toggleBrand(brand)} />
            {brand} <small className="muted">({inCategory.filter((p) => p.brand === brand).length})</small>
          </label>
        ))}
      </fieldset>
      {facets.map((facet) => (
        <fieldset key={facet.id}>
          <legend>{t(facet)}</legend>
          {facet.options.map(([value, count]) => (
            <label key={value}>
              <input type="checkbox" checked={filters.specs[facet.id]?.includes(value) ?? false}
                onChange={() => filters.toggleSpec(facet.id, value)} />
              {facetLabel(value, lang)} <small className="muted">({count})</small>
            </label>
          ))}
        </fieldset>
      ))}
    </details>
  );
}

export default function Sidebar({ products }) {
  const { t } = useLang();
  const { pathname, search } = useLocation();
  const listing = pathname === '/products';
  const current = listing ? new URLSearchParams(search).get('category') ?? '' : null;

  const link = (key, name) => (
    <Link key={key} to={key ? `/products?category=${key}` : '/products'}
      className={key === current ? 'on' : ''} aria-current={key === current ? 'page' : undefined}>
      <CategoryIcon category={key || 'all'} />
      <span>{t(name)}</span>
      <small>{products.filter((p) => !key || p.category === key).length}</small>
    </Link>
  );

  return (
    <aside className="sidebar">
      <nav className="side-box side-cats" aria-label={t('หมวดสินค้า', 'Categories')}>
        <h2>{t('หมวดสินค้า', 'Categories')}</h2>
        {link('', { th: 'สินค้าทั้งหมด', en: 'All products' })}
        {groupedCategories().map((group) => (
          <Fragment key={group.id}>
            <h3>{t(group)}</h3>
            {group.entries.map(([key, name]) => link(key, name))}
          </Fragment>
        ))}
      </nav>
      {listing
        ? <Filters products={products} />
        : (
          <Link className="side-box side-promo" to="/build">
            <CategoryIcon category="build" size={30} />
            <b>{t('จัดสเปคตามงบ', 'Build to your budget')}</b>
            <small>{t('ระบบเลือกชิ้นส่วนที่เข้ากันได้ให้', 'We pick compatible parts')}</small>
          </Link>
        )}
    </aside>
  );
}
