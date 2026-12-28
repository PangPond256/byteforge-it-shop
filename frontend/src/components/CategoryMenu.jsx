// ปุ่ม "หมวดสินค้า" บนแถบบน: เปิดได้จากทุกหน้า ชี้หรือกด › เพื่อดูแบรนด์ในหมวด
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { openCategories } from '../../../shared/catalog.js';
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

  return (
    <div className="cat-menu" ref={box}>
      <button type="button" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <CategoryIcon category="all" size={18} />{t('หมวดสินค้า', 'Categories')} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="cat-menu-panel">
          <ul>
            <li><div><Link to="/build" onClick={close}><CategoryIcon category="build" /><span>{t('จัดสเปคคอม', 'PC builder')}</span></Link></div></li>
            {onSale > 0 && (
              <li><div><Link to="/products?sale=1" onClick={close}><span className="flame" aria-hidden="true">🔥</span><span>{t('สินค้าลดราคา', 'On sale')}</span><small>{onSale}</small></Link></div></li>
            )}
            {openCategories().map(([key, name]) => {
              const brands = brandsOf(key);
              return (
                <li key={key} className={sub === key ? 'on' : ''} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSub(key); }}>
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
                      <b>{t(name)}</b>
                      {brands.map(([brand, count]) => (
                        <Link key={brand} to={`/products?category=${key}&brand=${encodeURIComponent(brand)}`} onClick={close}>
                          <span>{brand}</span><small>{count}</small>
                        </Link>
                      ))}
                      <Link className="all" to={`/products?category=${key}`} onClick={close}>{t('ดูทั้งหมด', 'View all')} →</Link>
                    </div>
                  )}
                </li>
              );
            })}
            <li><div><Link to="/products" onClick={close}><CategoryIcon category="all" /><span>{t('สินค้าทั้งหมด', 'All products')}</span><small>{products.length}</small></Link></div></li>
          </ul>
        </div>
      )}
    </div>
  );
}
