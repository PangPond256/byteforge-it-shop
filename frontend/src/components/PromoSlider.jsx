// สไลด์โปรโมชันบนหน้าแรก: เลื่อนเอง หยุดเมื่อชี้หรือโฟกัส ปัดบนมือถือได้
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import CategoryIcon from './CategoryIcon.jsx';

const DELAY = 30000;
const SWIPE = 50;

// รูปสินค้าที่โชว์ในสไลด์ซึ่งไม่มีรูปของตัวเอง: ตามหมวดของลิงก์ ไม่มีก็คละหมวดหลัก
function showcase(link, products) {
  const category = new URLSearchParams(link.split('?')[1]).get('category');
  const withImage = products.filter((p) => p.images.length && p.stock > 0).sort((a, b) => b.price - a.price);
  return (category ? withImage.filter((p) => p.category === category)
    : (link.startsWith('/build') ? ['gpu', 'cpu', 'mainboard'] : ['monitor', 'gear', 'case']).map((c) => withImage.find((p) => p.category === c)).filter(Boolean)).slice(0, 3);
}

function Art({ link, products }) {
  const picks = showcase(link, products);
  if (!picks.length) {
    return <span className="slide-art"><CategoryIcon category={new URLSearchParams(link.split('?')[1]).get('category') ?? 'build'} size={170} /></span>;
  }
  return (
    <span className="slide-photos" aria-hidden="true">
      {picks.map((p) => <img key={p.id} src={`/api/images/${p.images[0]}`} alt="" draggable="false" />)}
    </span>
  );
}

export default function PromoSlider({ slides, products = [] }) {
  const { lang, t } = useLang();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false); // ชี้เมาส์หรือโฟกัสอยู่
  const start = useRef(null);
  const swiped = useRef(false);
  const count = slides.length;
  const index = at < count ? at : 0;
  const go = (n) => setAt((n + count) % count);

  useEffect(() => {
    if (held || count < 2) return undefined;
    const timer = setTimeout(() => setAt((index + 1) % count), DELAY);
    return () => clearTimeout(timer);
  }, [index, held, count]);

  if (!count) return null;
  const text = (b, field) => (lang === 'en' && b[`${field}_en`]) || b[field];

  return (
    <section className="slider" aria-roledescription="carousel" aria-label={t('โปรโมชัน', 'Promotions')}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="slides" style={{ transform: `translateX(-${index * 100}%)` }}
        onPointerDown={(e) => { start.current = e.clientX; swiped.current = false; }}
        onPointerUp={(e) => {
          const moved = e.clientX - (start.current ?? e.clientX);
          if (Math.abs(moved) < SWIPE) return;
          swiped.current = true;
          go(index + (moved < 0 ? 1 : -1));
        }}
        onClickCapture={(e) => { if (swiped.current) e.preventDefault(); }}>
        {slides.map((b, n) => (
          <Link key={b.id} to={b.link} draggable="false" inert={n !== index}
            className={b.has_image ? 'slide' : `slide art theme-${n % 4}`}>
            {b.has_image
              ? <img src={`/api/banner-images/${b.id}?v=${b.image_rev}`} alt={text(b, 'title')} draggable="false" />
              : <Art link={b.link} products={products} />}
            {(!b.has_image || b.show_text) && (
              <span className="slide-text">
                <strong>{text(b, 'title')}</strong>
                {text(b, 'body') && <span>{text(b, 'body')}</span>}
                <em>{t('ดูเลย', 'See more')} →</em>
              </span>
            )}
          </Link>
        ))}
      </div>
      {count > 1 && (
        <>
          <button className="slider-arrow prev" aria-label={t('สไลด์ก่อนหน้า', 'Previous slide')} onClick={() => go(index - 1)}>‹</button>
          <button className="slider-arrow next" aria-label={t('สไลด์ถัดไป', 'Next slide')} onClick={() => go(index + 1)}>›</button>
          <div className="slider-dots">
            {slides.map((b, n) => (
              <button key={b.id} className={n === index ? 'on' : ''} aria-current={n === index}
                aria-label={t(`สไลด์ที่ ${n + 1}`, `Slide ${n + 1}`)} onClick={() => go(n)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
