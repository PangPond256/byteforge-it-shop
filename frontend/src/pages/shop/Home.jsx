// หน้าแรก: สไลด์โปรโมชัน เซตคอมแนะนำ และชั้นสินค้า
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BudgetPicks from '../../components/BudgetPicks.jsx';
import { ArticleCards } from './Articles.jsx';
import CategoryStrip from '../../components/CategoryStrip.jsx';
import PromoSlider from '../../components/PromoSlider.jsx';
import PromoTiles from '../../components/PromoTiles.jsx';
import { ProductCard } from '../../components/product.jsx';
import { recentIds } from '../../hooks/useRecent.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { CATEGORIES, openCategories } from '../../../../shared/catalog.js';
import { USES, recommend } from '../../../../shared/pcBuilder.js';

// งบที่ใช้จัดเซตแนะนำ (ชุดสำนักงานเลือกชุดที่คุ้มที่สุดภายในงบ)
const SETS = { office: 30000, gaming: 35000, creator: 60000 };

function Shelf({ title, more, brands, products, add, compare }) {
  const { t } = useLang();
  if (!products.length) return null;
  return (
    <section>
      <div className="section-head">
        <h2>{title}</h2>
        {brands?.length > 1 && (
          <div className="shelf-brands">
            {brands.map((b) => <Link key={b} to={`${more}&brand=${encodeURIComponent(b)}`}>{b}</Link>)}
          </div>
        )}
        {more && <Link to={more}>{t('ดูทั้งหมด', 'View all')} →</Link>}
      </div>
      <div className="grid shelf">{products.map((p) => <ProductCard key={p.id} product={p} add={add} compare={compare} />)}</div>
    </section>
  );
}

// สินค้าลดราคาเป็นแถวเลื่อนแนวนอน ให้ต่างจากหน้ารายการสินค้า
function SaleRail({ products, add, compare }) {
  const { t } = useLang();
  const rail = useRef(null);
  if (!products.length) return null;
  const scroll = (step) => rail.current.scrollBy({ left: step * rail.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="band band-sale">
      <div className="section-head">
        <h2>{t('🔥 ลดราคาตอนนี้', '🔥 On sale now')}</h2>
        {products.length > 5 && (
          <div className="rail-buttons">
            <button aria-label={t('เลื่อนซ้าย', 'Scroll left')} onClick={() => scroll(-1)}>‹</button>
            <button aria-label={t('เลื่อนขวา', 'Scroll right')} onClick={() => scroll(1)}>›</button>
          </div>
        )}
      </div>
      <div className="rail" ref={rail}>
        {products.map((p) => <ProductCard key={p.id} product={p} add={add} compare={compare} />)}
      </div>
    </section>
  );
}

// เซตคอมพร้อมประกอบ คำนวณจากของที่มีในสต็อกตอนนี้
function ReadySets({ products, add, setBuild }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const sets = Object.entries(SETS)
    .map(([use, budget]) => ({ use, ...recommend(products, use, budget, lang) }))
    .filter((s) => s.parts);
  if (!sets.length) return null;

  const customise = (parts) => {
    setBuild(Object.fromEntries(Object.entries(parts).map(([cat, p]) => [cat, p.id])));
    navigate('/build');
  };

  return (
    <section className="band band-sets">
      <div className="section-head">
        <h2>{t('เซตคอมแนะนำ พร้อมซื้อ', 'Ready-made PC sets')}</h2>
        <Link to="/sets">{t('เซตจากร้าน', 'Shop picks')} →</Link>
        <Link to="/build">{t('จัดเองตามงบ', 'Build your own')} →</Link>
      </div>
      <p className="muted">{t('จัดจากของที่มีในสต็อกตอนนี้ ผ่านการเช็กซ็อกเก็ต แรม และกำลังไฟแล้ว', 'Made from parts in stock now, with socket, RAM and power checked')}</p>
      <div className="sets">
        {sets.map(({ use, parts, total }) => (
          <article className={`set set-${use}`} key={use}>
            <header><h3>{t(USES[use].name)}</h3><span>{baht(total)}</span></header>
            <ul>
              {['cpu', 'gpu', 'ram', 'storage', 'mainboard'].filter((cat) => parts[cat]).map((cat) => (
                <li key={cat}><small>{t(CATEGORIES[cat])}</small><Link to={`/product/${parts[cat].id}`}>{parts[cat].name}</Link></li>
              ))}
            </ul>
            <small className="muted">{t(`ครบ ${Object.keys(parts).length} ชิ้น`, `${Object.keys(parts).length} parts in total`)}</small>
            <div>
              <button onClick={() => add(Object.values(parts).map((p) => p.id))}>{t('ใส่ตะกร้าทั้งชุด', 'Add the set to cart')}</button>
              <button className="secondary" onClick={() => customise(parts)}>{t('ปรับชิ้นส่วน', 'Customise')}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function Home({ products, add, compare, openChat, setBuild }) {
  const { t } = useLang();
  const [home, setHome] = useState(); // undefined = กำลังโหลด
  const [articles, setArticles] = useState([]);
  useEffect(() => { api('/api/articles').then(setArticles).catch(() => {}); }, []);
  useEffect(() => { api('/api/home').then(setHome).catch(() => setHome({ banners: [], tiles: [], best: [] })); }, []);

  const byIds = (ids) => ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const discount = (p) => 1 - p.price / p.list_price;
  const sale = products.filter((p) => p.list_price && p.stock > 0).sort((a, b) => discount(b) - discount(a)).slice(0, 8);
  const newest = products.filter((p) => p.stock > 0).sort((a, b) => b.id - a.id).slice(0, 5);
  const shelf = { add, compare };
  // แบรนด์ที่มีของมากสุดในหมวด
  const brandsOf = (cat) => {
    const count = {};
    for (const p of products) if (p.category === cat && p.stock > 0) count[p.brand] = (count[p.brand] || 0) + 1;
    return Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, 6);
  };

  return (
    <>
      <div className="hero">
        <PromoSlider slides={home?.banners ?? []} products={products} />
        {home && <PromoTiles products={products} custom={home.tiles} />}
      </div>
      <CategoryStrip />
      <SaleRail products={sale} {...shelf} />
      <ReadySets products={products} add={add} setBuild={setBuild} />
      <BudgetPicks products={products} />
      <Shelf title={t('ขายดีใน 30 วัน', 'Best sellers this month')} products={byIds(home?.best ?? []).slice(0, 5)} {...shelf} />
      <Shelf title={t('สินค้ามาใหม่', 'New arrivals')} more="/products" products={newest} {...shelf} />
      {['notebook', 'gpu', 'cpu', 'monitor', 'gear', ...openCategories().map(([k]) => k).filter((k) => k.startsWith('cat-'))].map((cat) => (
        <Shelf key={cat} title={t(CATEGORIES[cat])} more={`/products?category=${cat}`} brands={brandsOf(cat)} {...shelf}
          products={products.filter((p) => p.category === cat && p.stock > 0).sort((a, b) => a.price - b.price).slice(0, 5)} />
      ))}
      <Shelf title={t('ดูล่าสุด', 'Recently viewed')} products={byIds(recentIds()).slice(0, 5)} {...shelf} />
      {articles.length > 0 && (
        <section>
          <div className="section-head">
            <h2>{t('บทความแนะนำการเลือกซื้อ', 'Buying guides')}</h2>
            <Link to="/articles">{t('ดูทั้งหมด', 'View all')} →</Link>
          </div>
          <ArticleCards articles={articles.slice(0, 3)} />
        </section>
      )}
      <section>
        <h2>{t('ทำไมต้อง ByteForge', 'Why ByteForge')}</h2>
        <div className="features">
          <Link to="/build">
            <span>🛠</span><b>{t('ไม่รู้สเปคก็จัดคอมได้', 'Build a PC without knowing specs')}</b>
            <small>{t('บอกงบและการใช้งาน ระบบเลือกชิ้นส่วนที่เข้ากันได้ให้', 'Give a budget and use; we pick compatible parts')}</small>
            <em>{t('เริ่มจัดสเปค', 'Start building')} →</em>
          </Link>
          <button onClick={openChat}>
            <span>💬</span><b>{t('ผู้ช่วย AI ประจำร้าน', 'In-store AI assistant')}</b>
            <small>{t('ถามราคา สเปค ของในสต็อก หรือสั่งให้หยิบใส่ตะกร้า', 'Ask prices, specs and stock, or have it fill your cart')}</small>
            <em>{t('คุยกับ AI', 'Chat now')} →</em>
          </button>
          <Link to="/track">
            <span>🔒</span><b>{t('โอนแล้วพักเงินไว้ก่อน', 'Your transfer is held first')}</b>
            <small>{t('ยังไม่นับเป็นรายได้ร้านจนคุณรับของ มีปัญหาแจ้งได้', 'Not released until you receive the goods; report problems')}</small>
            <em>{t('เช็กคำสั่งซื้อ', 'Track an order')} →</em>
          </Link>
          <Link to="/products">
            <span>⇄</span><b>{t('เทียบสเปคก่อนซื้อ', 'Compare before you buy')}</b>
            <small>{t('เลือกได้ 3 รุ่น ไฮไลต์จุดที่ต่างกันให้', 'Pick up to 3 models; differences are highlighted')}</small>
            <em>{t('เลือกสินค้า', 'Browse')} →</em>
          </Link>
        </div>
      </section>
    </>
  );
}
