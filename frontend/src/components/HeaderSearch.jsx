// ช่องค้นหาบนหัวเว็บ: พิมพ์แล้วเห็นรูป ราคา และสต็อกทันที กดเลือกได้เลย
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { matchesQuery } from '../lib/search.js';
import { CATEGORIES } from '../../../shared/catalog.js';
import CategoryIcon from './CategoryIcon.jsx';
import { SearchIcon } from './icons.jsx';
import { Price, Stock, Thumb } from './product.jsx';

const SHOWN = 6;

export default function HeaderSearch({ products }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const found = q.trim() ? products.filter((p) => matchesQuery(p, q)) : [];

  const close = () => { setOpen(false); setQ(''); };
  useEffect(close, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function submit(e) {
    e.preventDefault();
    navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products');
    close();
  }

  return (
    <div className="search-box" ref={box} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <form className="search" role="search" onSubmit={submit}>
        <input type="search" value={q} autoComplete="off" aria-label={t('ค้นหาสินค้า', 'Search products')}
          placeholder={t('ค้นหาสินค้า แบรนด์ หรือ SKU', 'Search products, brands or SKU')}
          onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
        <button aria-label={t('ค้นหา', 'Search')}><SearchIcon /></button>
      </form>
      {open && (
        <div className="suggest">
          {!q.trim() && (
            <>
              <small>{t('เลือกดูตามหมวด', 'Browse by category')}</small>
              <div className="suggest-cats">
                {Object.entries(CATEGORIES).map(([key, name]) => (
                  <Link key={key} to={`/products?category=${key}`} onClick={close}><CategoryIcon category={key} size={18} />{t(name)}</Link>
                ))}
              </div>
            </>
          )}
          {found.slice(0, SHOWN).map((p) => (
            <Link key={p.id} to={`/product/${p.id}`} className="suggest-item" onClick={close}>
              <Thumb product={p} />
              <span><b>{p.name}</b><Stock stock={p.stock} /></span>
              <Price product={p} />
            </Link>
          ))}
          {q.trim() && !found.length && <p className="muted">{t('ไม่พบสินค้า ลองคำอื่น เช่น ชื่อแบรนด์หรือรุ่น', 'Nothing found. Try a brand or model name.')}</p>}
          {found.length > 0 && (
            <Link className="suggest-all" to={`/products?q=${encodeURIComponent(q.trim())}`} onClick={close}>
              {t(`ดูผลทั้งหมด ${found.length} รายการ`, `See all ${found.length} results`)} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
