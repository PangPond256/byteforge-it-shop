// แถวหมวดหมู่บนหน้าแรก: เลื่อนซ้ายขวาได้เมื่อหมวดมากกว่าความกว้างจอ
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CategoryIcon from './CategoryIcon.jsx';
import { useLang } from '../i18n.jsx';
import { openCategories } from '../../../shared/catalog.js';

export default function CategoryStrip() {
  const { t } = useLang();
  const row = useRef(null);
  const [can, setCan] = useState({ prev: false, next: false });

  const measure = () => {
    const el = row.current;
    if (!el) return; // ออกจากหน้าแรกไปแล้ว
    const next = { prev: el.scrollLeft > 4, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 };
    setCan((now) => (now.prev === next.prev && now.next === next.next ? now : next));
  };
  useEffect(() => {
    const watcher = new ResizeObserver(measure);
    watcher.observe(row.current);
    return () => watcher.disconnect();
  }, []);

  const move = (direction) => row.current.scrollBy({ left: direction * row.current.clientWidth * 0.8 });

  return (
    <div className="cat-strip">
      {can.prev && <button type="button" className="prev" aria-label={t('เลื่อนไปทางซ้าย', 'Scroll left')} onClick={() => move(-1)}>‹</button>}
      <nav className="cat-tiles" ref={row} onScroll={measure} aria-label={t('หมวดสินค้า', 'Categories')}>
        {openCategories().map(([key, name]) => (
          <Link key={key} to={`/products?category=${key}`}>
            <span><CategoryIcon category={key} size={30} /></span>{t(name)}
          </Link>
        ))}
      </nav>
      {can.next && <button type="button" className="next" aria-label={t('เลื่อนไปทางขวา', 'Scroll right')} onClick={() => move(1)}>›</button>}
    </div>
  );
}
