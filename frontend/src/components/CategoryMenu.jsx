// ปุ่ม "หมวดสินค้า" บนแถบบน: เปิดได้จากทุกหน้า หมวดจัดเป็นกลุ่ม กด › เพื่อดูแบรนด์ในหมวด
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { groupedCategories } from '../../../shared/catalog.js';
import CategoryIcon from './CategoryIcon.jsx';

export default function CategoryMenu({ products }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(''); // หมวดที่กางแบรนด์อยู่
  const box = useRef(null);
  const { pathname, search } = useLocation();
  const close = () => { setOpen(false); setSub(''); };
  useEffect(close, [pathname, search]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!box.current.contains(e.target)) close(); };
    const escape = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const inCategory = (key) => products.filter((p) => p.category === key);
  const brandsOf = (key) => {
    const count = {};
    for (const p of inCategory(key)) count[p.brand] = (count[p.brand] || 0) + 1;
    return Object.entries(count).sort((a, b) => b[1] - a[1]);
  };
  const onSale = products.filter((p) => p.list_price && p.stock > 0).length;

  const item = (key, name) => {
    const brands = brandsOf(key);
    return (
      <li key={key} className={sub === key ? 'on' : ''}>
        <div>
          <Link to={`/products?category=${key}`} onClick={close}>
            <CategoryIcon category={key} /><span>{t(name)}</span><small>{inCategory(key).length}</small>
          </Link>
          {brands.length > 0 && (
            <button type="button" aria-expanded={sub === key} aria-label={t(`แบรนด์ในหมวด${name.th}`, `${name.en} brands`)}
              onClick={() => setSub(sub === key ? '' : key)}>›</button>
          )}
        </div>
        {sub === key && brands.length > 0 && (
          <div className="cat-sub">
            {brands.map(([brand, count]) => (
              <Link key={brand} to={`/products?category=${key}&brand=${encodeURIComponent(brand)}`} onClick={close}>
                <span>{brand}</span><small>{count}</small>
              </Link>
            ))}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="cat-menu" ref={box}>
      <button type="button" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <CategoryIcon category="all" size={18} />{t('หมวดสินค้า', 'Categories')} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="cat-menu-panel">
          <div className="cat-groups">
            {groupedCategories().map((group) => (
              <section key={group.id}>
                <h3>{t(group)}</h3>
                <ul>{group.entries.map(([key, name]) => item(key, name))}</ul>
              </section>
            ))}
          </div>
          <div className="cat-quick">
            <Link to="/build" onClick={close}><CategoryIcon category="build" /><span>{t('จัดสเปคคอม', 'PC builder')}</span></Link>
            {onSale > 0 && <Link to="/products?sale=1" onClick={close}><span className="flame" aria-hidden="true">🔥</span><span>{t('สินค้าลดราคา', 'On sale')}</span><small>{onSale}</small></Link>}
            <Link to="/products" onClick={close}><CategoryIcon category="all" /><span>{t('สินค้าทั้งหมด', 'All products')}</span><small>{products.length}</small></Link>
          </div>
        </div>
      )}
    </div>
  );
}
